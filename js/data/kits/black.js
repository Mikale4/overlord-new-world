// The Black Mage's advancements and awakenings.
export default `
# ja_necromancer school:necro
m
Up, All of You|u sum:skeleton_warrior:2:6|He does not say please
Marrow Spike|s x1.3 negative bleed.6:3|It was yours a moment ago
Grave Dirt|s x1 a1 negative slow.6:2 poison.4:3|He throws a handful. It lands in the next century
Command the Dead|P summon%30|They did not follow orders half so well alive
Tomb Cold|P matk%8 resist:negative:40 resist:cold:20|He sleeps down there. It saves on wood
Nothing Is Wasted|P killsp%18 killheal%8 foefall>mp5|He keeps the buttons as well
Corpse Lance|s x1.7 l7 negative ign.3|It used to be a rib. It used to be a number of ribs
Rot From Inside|s x1.4 negative fester.8:3 def_down.6:3|You smell it before you feel it
Ghoul Pit|u sum:ghoul:2:6|He takes the grating off and steps back
Raise the Captain|u sum:death_knight:1:5|He was buried in his armour. It still fits
Bone Storm|s x.45 *6 a1 negative|All of them. Out of the ground. Sideways
Death Sentence|s x2.7 negative exec.2|He looked it up in the parish book
Shovel on His Shoulder|P foefall.4>rise:skeleton:3|He is only ever passing
Bone Ring, Bone Button|P grave%4 resist:negative:20|His tailor asked once, and never again
They Carry Him Now|P company%5 call>shield:2|His feet have not touched the road since spring
f
Please Come|u sum:ancestor_spirit:2:6|She leaves out bread, and a chair
Cold Hand in Yours|s x1.1 negative steal.4|She only wants you to meet somebody
Hush, Little Bones|h x1.4 r5 @shield:2|She is singing to somebody who is not you
They Remember Her|P summon%22 cover%8|She learned all their names first
Lantern for the Lost|P mpregen%4 mdef+6|They see it from a very long way off
Between Two Breaths|P drain%8 matk%6|She has one foot over the line. It is only cold at first
Wail of the Left Behind|s x1.2 a2 self negative fear.5:2 fear>x1.3|They have a lot to tell you
It Has Been Waiting|s x1.8 negative perill.18|It has been waiting for you since the bridge
Graveside Promise|a r5 regen1:4 atk_up1:4:.25|She said she would look after them
Procession of Lanterns|u sum:wraith:2:6|They come over the hill two by two, very quietly
Speak to Her|s x2.5 negative stun.4:1|It is your grandmother. She is very disappointed
Give Them Back|h r3 revive.5 then>~shield:2|She asked nicely. Down there, that is rare
Sets a Place for Them|P company%4 callfall>&hp8|The chairs scrape in by themselves
Lullaby for the Buried|P every3>&regen:1,&mp4|They used to be such light sleepers
Grey in One Night|P matefall>rise:wraith:4|She got up in the morning and went to find him
# jw_deathlord school:necro
m
Throne of Ribs|P summon%50 matk%8 callfall>shield:2|It is not comfortable. It is not supposed to be
King Under the Ground|P hp%14 regen%2 resist:negative:75|Everybody comes to him in the end
Tax on the Living|P drain%10 killsp%25|You have been paying it since the day you were born
Every Grave in the Valley|u sum:death_knight:2:7 then>!fear:2|All the dogs have stopped barking
Harvest Home|s x2.3 a3 negative exec.18 kill>rise:skeleton_warrior:4|One swing. It is a very old field
The Black Crown Speaks|s x3.7 negative silence.6:2 ign.3|Three words. You used to know what they meant
Toll the Whole Village|d a3 r7 negative fear.6:2 grave>!silence:2|It has eleven houses, and one bell
Your Captain, I Think|s x2.6 r7 negative kill>rise:death_knight:4|He did not have to raise his voice
Harrow the Field|s x1.7 l8 negative steal.3 grave>x1.35|Something came up behind the plough
f
Mother of the Quiet|P summon%40 heal%14 cover%12|They come to her window
Door Left Open|P undying mpregen%4|She has never got round to closing it
No Such Thing as Gone|P echo%28 matk%10|You hear it twice. The second time is them
All Souls' Night|u sum:wraith:4:7 then>&hidden:1|They have come such a long way, and they all know you
River With One Bank|s x2.2 a3 negative slow.8:3 mpsteal.4|You will want a coin
Come Home|h r5 revive1 then>~rage:2|She opened her arms, and there was somebody in them
Hold Hands, Everyone|p a4 shield:3 then>&empower:3,&regen:3|Some of them had only the one
Dress of Moths|b empower:4:.4 regen:4:.08 crowd>nova70:negative|They took off all at once
Ask Them Nicely|d r7 charm.5:2 fear.5:2 live>!silence.5:2|Her aunt is standing behind you
# ja_warlock school:arcane
m
Pact Fire|s x1.4 fire burn.5:3 burn>sip6|It is not his. He is only allowed to throw it
Little Devil|u sum:pact_fiend:1:6|It came with the contract
Ember Collar|d r6 burn1:3:9 silence.4:1|It is a gift. You may not take it off
Signed in Red|P matk%14 mp%-8 kill>mp5|He read all of it. Some people say you should not
Smile of the Third Party|P pres%14 ail%14 curse.35>copy|There is another smile just behind it
Brimstone Lungs|P resist:fire:50 dtype:fire:14|He can taste the coal seams
Hell Is Below You|s x1.5 a1 fire ground:fire:3 many>mp6|He tapped twice on the floor with his heel
Pay With Somebody Else|s x1.8 fire steal.35|It said a soul. It did not say whose
Shackles From Under|s x1.2 fire root.7:2 atk_down.5:2|They were warm already
Clause Nineteen|s x2.8 fire hp.1|It costs him. It costs you a good deal more
The Creditor|u sum:pact_fiend:1:7:the_creditor then/1>coin8|It has come about the account
Rain of the Lower City|s x.6 *4 a2 fire burn>!fear:1|It is only coming down from up there because he asked it to
Reads the Small Print|P thrift%10 cursed>empower:2|He wrote some of it
Red Ink|P hurt.35>sip4,mp3|It is not all his
Knocks Twice, Lets Himself In|P start>!def_down:2 dtype:fire:10|You did say, come in
f
The Other Eye|d r7 atk_down.8:3 mark.6:2 then>sip8|She closed the other one
Hair and Wax|d r6 poison.9:4:8 slow.5:3 poison>!def_down:3|It has your button on it
Frog in the Throat|d r6 silence.8:2|A real one. A green one
Kept for Years|P dot%35 ailturns+1 curse.4>!fester:2|In the pantry, behind the plums
Crooked Finger|P ail%25 curse.5>wither3:def:4|She points, and it is a bit your fault
Black Cat, White Cat|P mpregen%3 critted>!mark:3,!def_down:2|One of them is lucky. You will not find out which
Cauldron Weather|s x1 a2 poison.7:3:8 blind.4:2 poison|It smells of cloves, and something under the cloves
Pins|s x.5 *5 bleed.5:3 bleed>leech5|She does it while she is talking to somebody else
Your Own Bad Luck|d r6 def_down1:3:.3 mdef_down1:3:.3 then>stretch1|It had been following you for some time. She only introduced you
Curse on the House|d a2 r7 atk_down.8:3 fester.8:3 poison.6:3:9|Yours, and next door's
All the Pins at Once|s x1.8 burst perill.2|She closes her hand
Seventh Daughter's Word|s x2.4 silence.6:2 poison.8:4:12|She did say you would be sorry
Thirteenth Stitch|P curse.4>!slow:2 ail%8 kill>mp4|She always drops it on purpose
Button Eyes|P near.3>pass,!atk_down:1|The doll has your coat on
Milk Turns When She Sings|P healed%8 foemend>!poison:3:6|You will go off cheese as well
# jw_archfiend school:arcane
m
The Pact Works Both Ways|P matk%18 drain%8 hurt>grow3:pow:5|It signed as well. It should have read it too
Horns Under the Hood|P resist:fire:75 hp%14 dtype:fire:18|He files them on Sundays
Landlord of the Pit|P summon%35 pres%20 call>&atk_up:3|They pay him, now
Open the Lower Gate|s x2.3 a3 fire burn.7:4:14 fear.4:2 fear>x1.35|He has the key on his watch chain
Final Demand|s x3.9 fire hp.12 exec.15|You did have thirty days
Nine Hands Out of the Ground|s x1.8 a2 fire root.8:2 def_down.6:3:.35|They are all right hands. Think about that
Foreclosure|s x2.8 r7 fire ill>x1.35 kill>coin12|He had sent three letters
Horns, for the Evening|b empower:4:.45 atk_up:4:.3 then>nova70:fire|He takes them off for supper
Clause Nine|d r7 silence.8:2 def_down1:3:.35 then>rob|Nobody has ever got as far as clause nine
f
Mother of Curses|P ail%35 ailturns+1|She had a hundred of them, and she loves each one
What She Said in the Cradle|P exploit%35 matk%8|She was not invited. She came anyway
Never Sank|P tenacity%40 mpregen%4 undying|They tried it twice. The pond is named after her
Thirteen Years of It|d a3 r8 poison1:5:20 atk_down1:4:.35 fester1:4 slow.6:3|You broke the mirror yesterday, but she is backdating it
House on Its Own Legs|s x2.5 a2 blunt push2 stun.35:1|It turned round, and it looked at you, and it sat down
Thimble Full of Night|s x2.6 burst perill.25 blind.8:2|She has been adding a drop every winter
The Bride's Side|u sum:pact_fiend:2:5 then>&haste:2|There were a great many of them, and they brought gifts
Hiss|d a2 r7 poison.8:4:9 slow.7:2 then>strip|Every cat for three streets answered
Kiss It Worse|s x2 r5 steal.6 fester1:3 hit>stretch1|She blew on it, and it began to smoke
# ja_voidcaller school:arcane
m
Hole in the Air|s x1.3 a1 negative pull1|He made it with his thumb
Weight of Nothing|s x1.2 negative slow.7:2 def_down.5:2|There is none of it, and it is on top of you
Swallow the Spell|b mdef_up:4:.5 shield:3|It went in there. It has not come out
Holds It Open|P matk%10 fort+4|You can see the strain in his neck
Hungry Edges|P ign%10 dtype:negative:14 hit.35>sip4|Do not stand on that side of him
Quiet Mind, Quiet Room|P mpregen%4 tenacity%20|He does not dream. He checked
Crushing Dark|s x1.8 negative ign.4 clean>!silence:1|It only looked small because it was so far away
Drag Them Under|s x1.2 a2 r7 negative pull2 root.4:1|They dug their heels in. You can see the marks
Event Horizon|s x1.2 a2 self negative slow.8:2 taunt.4:1|All the light in the field is leaning toward him
Take Apart|s x2.7 negative def_down.7:3:.35|He started with the edges
Collapse|s x1.8 a2 negative stun.35:1 many>pull1|It shuts. It was full of you
Nothing Between Us|s x2.2 l8 negative dispel|A long black line, and the end of it is very close to your face
Eats the Echo|P foecast.5>sip8|You heard the first half
Weighs a Little Less|P move+1 kill>grow3:pow:4|There is a gap behind his third rib
Pebble That Falls Up|P spelled.4>!swap|He was holding it by the string
f
It Blinked|s x1.2 negative fear.6:2 fear>x1.3 night>x1.2|Look into it. No, a little longer
Small Black Thing|u sum:void_spawn:1:6|It followed her home. She does not feed it. It eats
Whisper From the Other Side|d r7 silence.6:2 atk_down.6:3|It knows the thing you did
Something Looks Out|P ail%18 matk%7 curse>grow2:pow:6|Her left eye is hers
Empty Lullaby|P mpregen%3 pres%12 foecast>sip5|You catch yourself humming it on the stairs
Does Not Cast a Shadow|P mdef+4 spelled>hidden:1|She lent it out
Stare Back|s x1.6 negative stun.35:1 mpsteal.4|You looked first
Teeth in the Dark|s x.6 *4 negative steal.15|There are more of them than there is mouth
Forget the Way Home|d a1 r6 blind.6:2 charm.3:1 slow.5:2|It was just there. It had a green door
Let It Look at You|s x2.4 negative fear.7:2 perill.12|All of it. All at once. It is very interested
They Come When It Is Open|u sum:void_spawn:3:5 then>!fear:2|She counted three. There was no fourth one. She counted three
Devour the Moon|s x1.7 a2 negative blind.8:2 mpsteal.3|Something took a bite out of it, and that was the light you were using
Window Left Open|P every4>sum:void_spawn:2|It was shut when she went to bed
Hums One Note Under|P mpregen%2 cast3>!mdef_down:2|Dogs will not stay in the room
Blot|P hit.3>wither3:mdef:5|It is spreading. She was so careful
# jw_oblivion school:arcane
m
Nothing Left to Lose|P matk%20 undying|He put it all in there. It is lighter this way
The Hole Holds Him|P taken%10 thorns%20 mpregen%3|It has grown fond of him
All Things Fall|P area%25 ign%15|Some of them take a while
End of the Page|s x4.2 negative ign.5 hp.08|There was more. It is white after this
Swallow the Field|s x2.1 a4 r8 negative pull2 slow.7:2|Hedge and ditch and gate and you
Zero|s x2.9 a1 negative dispel silence.7:2 mpsteal.5|He counted down. That is what was there
Name Struck Out|d r7 silence.8:2 then>strip,!mark:3|He used a ruler
The Hole Has a Hole|s x1.7 a2 r7 negative pull2 many>mp12|Something in it is chewing
Never Was a Door|b blink7 empower:3:.4 then>nova60:negative|You came in by it, you say
f
It Knows Your Name|P ail%30 matk%14 exploit%20|She told it. It asked so politely
Her Eyes Are Windows|P pres%25 tenacity%35 mdef+8|You can see quite a long way in
Loved by the Dark|P drain%10 summon%30 callfall>leech6|It holds her hand when she crosses the road
The Whole Sky Opens Its Eye|s x2.2 a4 r8 negative fear.7:2 mark.6:3|You thought that they were stars
Everyone You Have Forgotten|u sum:void_spawn:4:7 grave>empower:4|They remember you
Sleep Without a Bottom|s x2.6 a2 negative sleep.6:3 blind.8:2|You are still falling asleep
Everyone's Shadow Stood Up|d everyone r9 slow.7:2 night>!fear:2|They did not all go back
Hush, It's Listening|s x2.6 r7 negative mage>!silence:2 kill>sum:void_spawn:4|It has your voice nearly right
Moth in the Dark Half|b empower:4:.4 hidden:2 then>pass|It was drawn to the other thing
`;
