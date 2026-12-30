// The Thief's advancements and awakenings.
export default `
# ja_assassin need:none
m
heart_piercer
Follow Him Home|b hidden:2 acc_up:3:20 night>surecrit|He knows which stair creaks
The Mark|d r8 mark1:3 def_down.6:3 then>!slow:1|A little cross in chalk, by the door
between_the_ribs
One Knife|P when:knife atk%12 crit+5|He has only ever owned the one
Patient Man|P opener%30|He was under the bed for two days
shadow_step
Hand Over the Mouth|m x1.5 behind silence1:2 need:edged|It is his other hand
Cold Kidney|m x1.7 bleed.8:3 back.5 need:edged|You felt somebody bump into you
assassinate
Job Done|m x2.4 exec.25 crit15 need:edged|He is already washing his hands
Night's Work|m x2.8 back.8 crit20 need:edged kill>hidden:1|One lamp goes out, and then he does
Leaves No Mud|P kill>stride3,hidden:1|There is a rug by the door. He used it
Counts the Guards|P outnum>next25|Eleven. He has done eleven before
Two Coins for the Eyes|P finisher%14 kill>coin4|He pays the boatman out of his own purse
f
Something in the Wine|d r5 poison1:4:9 slow.5:2|You did think it was a little sweet
Wet the Blade|b atk_up:3:.2 acc_up:3 then>next20 then>surecrit|Green, and it does not drip
Needle Ring|m x1.1 poison.9:4:8 need:none then>slip1|She shook your hand
Slow Poison|P dot%30 ailturns+1 kill>spread,hp4|You have until Thursday
quick_knife
Knows the Dose|P ail%20 curse.4>wither3:atk:4|By weight, by age and by how rude they were
Courtesy Knife|m x1.4 perill.2 need:edged kill>ready|You were dead anyway. She has manners
Breath of the Lily|d a1 r5 poison.9:3:8 blind.4:2|White dust, and a very pretty smell
shadow_cloak
The Last Sip|m x1.9 burst need:none|It was in the cup, in the bread and on the knife
mark_for_death
Kiss for the Widower|m x2.3 poison1:4:14 sleep.4:1 need:none|On the forehead
Taster Never Woke|P dot%18 kill>spread|She had asked for his recipe, too
Glove With One Finger Off|P hit.35>!poison:3:5|You would shake her hand. Everybody does
Asks After Your Mother|P start>!def_down:3,!mark:2|She already knew how she was
# jw_nightblade need:edged
m
Nobody Saw Anything|P finisher%35 kill>hidden:1|They were all looking at him
The Dark Is a Door|P opener%40 eva+8|He has the key
Death in One|P when:knife atk%20 ign%15|He has never needed the other hand
Lights Out|m x3.8 behind crit30 back.5|You heard the match being pinched
Seven Doors, Seven Beds|m x.62 *6 crit15 bounce1|All in the one night, and home for breakfast
Contract With the Moon|b hidden:3 atk_up:4:.4 haste:2|She signs with her edge
Lamp After Lamp|m x1.4 *2 behind need:edged night>x1.4 kill>ready|The street went dark from the far end
Nothing in the Mirror|b hidden:2 then>cool1,next50|You looked twice. That was the time he needed
Cut the Bell Rope|m x2.5 silence.8:2 need:edged clean>x1.3|Nobody was going to come
f
Queen of the Little Bottles|P dot%60 ailturns+1 foefall>blast50:poison|The labels are in her own hand
Everything She Touches|P ail%35 exploit%25 curse.5>stretch1|She wears gloves for your sake
Cold by Morning|P killsp%20 eva+8 finisher%20|You did sleep well
Garden of Night Flowers|d a3 r6 poison1:4:16 sleep.35:2 fester.8:3|They only open after dark
All of It at Once|m x2.8 burst perill.15 crit15|She snaps her fingers. It was only waiting to be asked
Black Honey|m x2.4 poison1:5:22 atk_down1:3:.35 def_down1:3:.35|You asked for another spoonful
Second Glass|d a1 r6 poison1:4:9 then>stretch1|The first one was only to make you thirsty
Hairpin|m x2.7 behind need:edged ill>x1.4|It held her hair up all evening
Widow's Kiss|m x2 poison1:4:10 need:edged poison>x1.4 then>stretch1|You will think of her for the rest of your life
# ja_ninja need:none
m
Fan of Steel|r x.6 *3 need:thrown bleed.3:2|Three fingers, three points
Gone in Smoke|b hidden:2 cleanse|There is a log where he was. It has your knife in it
Chain and Weight|m x1.2 r3 pull2 slow.6:2 blunt|You feel it go round, and then you feel it go tight
shuriken_arts
Iron Sandals|P move+1 def+2 eva+4|He ran on water in them, once, for a bet
Endure|P fort+7 regen%2 low>hidden:1,hp10|He held a hot coal for a whole prayer
Exploding Tag|r x1.5 a1 fire delay.2 need:none|It is only paper. Read it quickly
Smoke and Three Knives|m x.7 *3 blind.5:2 need:edged|One of them is him
Tie Him Down|r x.9 root.7:2 bleed.5:2 need:none|Wire. You find it by moving
rain_of_steel
Giant Star|r x2.3 l7 bleed.7:3 need:none many>coin2|It takes both hands, and it comes back, eventually
Straw Man, Steel Man|b eva_up:3:35 guard:3:.7 then>!swap|You are hitting the wrong one
Rope in the Sleeve|P move+1 hurt.25>slip2|He was not climbing. He was waiting for you to look up
Breathes Through a Reed|P regen%2 still>hidden:1|Half a day, once. There were leeches
Smoke for Supper|P low>hidden:2,ground:smoke:2|The kitchen filled up, and he had left with the rice
f
Two of Me|u sum:mirror_self:1:5|Which of them winked at you?
Fire Seal|s x1.2 a1 fire burn.5:3 mp burn>x1.4|Fingers, fingers, breath
Shadow Pinned|d r6 root.8:2 slow.6:2 mp night>&hidden:1|She put a needle in it. It was yours
Hand Signs|P matk%8 acc+6 cast3>free|Forty-four of them. Half are rude
Wears Other Faces|P eva+7 pres%8 start/1>next20|She has been the maid all week
Shadow Reserve|P mp%20 mpregen%3 dry>mp30,sp30|She keeps some of the night in a jar
Water Dragon Seal|s x1.3 l7 cold push1 mp|It was a very small pond
hidden_blades
Nest of Shadows|s x1 a2 negative silence.5:2 mp|Your own shadow has its hand over your mouth
Too Many of Her|u sum:mirror_self:3:4 then>next40|They all say it at the same time. You did not catch it
Lightning Blade Seal|m x2.3 lightning ign.4 crit15 need:none mp|You can hear the birds in it
Gate of the Ninth Seal|s x2.1 a1 fire burn.8:3 mp burn>blast60:fire|She only ever does it from far away
Paper Doll|P critted>slip4,hidden:1|You stabbed a very good drawing of her
Hums the Fourth Seal|P cast4>nova40:fire|Three is polite. Four is a warning
Bell Off the Cat|P spelled>cool1,mp5|You cannot hear her. Neither can the cat
# jw_shinobi need:none
m
Village With No Name|P first+1 eva+8 atk%10|It is not on any map, and you are standing in it
Master of Iron Weather|P when:thrown atk%18 fresh%12|Cloudy, with points
He Was the Floor|P opener%35 tenacity%30|Nobody looks down
Ten Thousand Stars|r x.45 *9 a1 bleed.4:3 kill>hidden:2|The sky is lower than usual tonight
Severed Moon|m x3.5 behind crit25 bleed>x1.35|You see your own back, for a moment
Forbidden Scroll|b hp.15 atk_up:4:.45 haste:3 eva_up:4|He was told never to open it. He has read it twice
Shadow Has a Shadow|b hidden:1 decoy:2 then>next40|They do not agree about lunch
Caltrops, Everywhere|g r5 a2 ground:brambles:3 then>!bleed:3|He counted out two hundred, and swept up none
Star Behind the Star|r x1.2 *3 need:none hit>!mark:2 kill>leap80:pierce|You dodged the one you saw
f
The One Who Taught the Shadows|P matk%14 atk%12 eva+7|They still call her aunt
Every Face in the Crowd|P fresh%18 foebuff>copy|All of them are watching you, and all of them are her
Threads in the Dark|P ail%25 exploit%22 curse>mp3|You have been walking into them since the gate
Nine-Tailed Flame|s x1.9 a2 fire burn.8:3 fear.4:2 mp|It is very old, and it likes her
Army of One Woman|u sum:mirror_self:4:5 then>&eva_up:2|She has never needed anybody else, but it is nice to have company
Shadow Stitching|d a2 r7 root1:2 silence.6:2 def_down.7:3 mp|She bites off the thread
Moonlight, Folded|m x2.6 behind night>x1.3 kill>&hidden:1|She put it away in her sleeve
Seals Both Doors|d a2 r7 silence.7:2 root.6:2 then>free|There was a window. There was
Dance of Eight Lanterns|s x1.1 *3 a1 fire mp burn>x1.3 many>haste:2|Seven of them are her
# ja_phantom_thief need:none
m
Calling Card|d r7 mark1:3 taunt.4:1 then>rob|It says what, it says when, and it has a drawing of him on it
Pocket Sand and Apologies|m x1 blind.8:2 @eva_up:1:20 need:none|Terribly sorry
Coat Over Your Head|m x1.1 blind.6:1 atk_down.6:2 behind need:none|It is a very good coat
Cape and Top Hat|P eva+6 pres%12 dodge>!charm.3:1|He could wear something quieter. He will not
Lightest Fingers|P gild%2 crit>coin2|It is not that he needs the money
Always a Way Out|P tenacity%30 move+1|There are three. You are guarding two
Swapped|m x1.5 mpsteal.6 @atk_up:2 need:none|You had a sword. Now you have a spoon
Trick Rope|b blink6 eva_up:1:25 crowd>free|Up, over, and a bow at the top
Your Watch, I Think|m x1.6 steal.2 slow.7:2 need:none|He holds it to your ear before he keeps it
Curtain Down|m x2.6 blind.6:2 crit20 need:none|Lights off. Lights on. No diamonds. No him
What You Love Most|m x2.3 dispel atk_down.6:3 need:none|He has it in his hand. You are not wearing it any more
Applause From the Rooftop|b hidden:2 haste:2 cleanall|Good night, Inspector
Always a Spare Key|P cursed>steady,cool1|He has one for that, too
Signs the Guest Book|P foefall>coin2 pres%8|In capitals, with a flourish
Rather Good Shoes|P move+1 start>stride2,haste:1|You would run in them as well
f
Eyes Like Saucers|d r5 charm.4:1 atk_down.6:2 mage>sip12|Who, me?
Dance With the Guard|m x1.2 slow.6:2 need:none hit.5>copy|You are holding her hat, and she is holding your keys
Kiss for Your Trouble|m x1.1 steal.35 def_down.6:2 need:none|You will tell them all about it. You will leave some parts out
Everybody's Sweetheart|P pres%16 heal%8|The magistrate cried when she was acquitted
Borrowed Diamonds|P gild%2 mdef+5|She means to give them back. She does
You Will Thank Her|P drain%6 eva+5|You wrote her a letter afterwards
Smoke and Silk|b hidden:1 eva_up:3:25 then>stride3|One glove, slowly, on the floor
Oh, You Dropped This|m x1.5 mpsteal.8 silence.4:2 need:none|You did not drop it
Tripped Alarm|d a2 r6 stun.35:1 slow.5:2 sonic|Every bell in the house, and all at the wrong end of it
Grand Exit|m x2.2 a1 self blind.6:2 @hidden:1 need:none|Through the skylight, in the good dress
Heart Stolen|d r6 charm.6:2 mark1:2|She sends you a photograph of it from the coast. It is a painting. There are no photographs
Everything in the Safe|m x2 dispel mpsteal1 need:none|Even the dust
Your Watch, I Believe|P hit.35>strip|It keeps good time. She checked
Sat in the Front Row|P foecast>mp6|She clapped, and took notes
Never Pays for Dinner|P mended>coin2 pres%8|Somebody always insists
# jw_king_thieves need:none
m
All Doors Are Open|P first+1 move+1 moved4>hidden:1|They put in better ones. He sends them flowers
Prince of the Rooftops|P gild%3 atk%10|There are more coins up there than you would think
Never Once Caught|P undying tenacity%35|He has been arrested eleven times. It was never him
Stole the Moon|m x3 dispel blind.6:2 mpsteal1 need:none|It will be back by the end of the month
Crown Jewels|p a3 shield1:3 atk_up:3:.3|He hands them round. Try it on
The Perfect Crime|m x3.6 behind crit30 need:none kill>coin10|Nothing is missing. You are, a bit
The Door Was Painted On|b blink7 hidden:1 then>!blind:2|Nine guards ran into it
Your Sword, Sir|m x1.8 atk_down1:3:.35 need:none hit>rob kill>coin8|He handed it back. It was a different one
Chandelier|s x2.3 a2 r7 blunt sp stun.3:1 many>stride4|He had always wanted to
f
Her Majesty Requests|P pres%28 killsp%18|She only wears the crown on Sundays
Gave It All to the Poor|P gild%3 cover%10 heal%12|They leave their back doors open for her
Loveliest Liar Alive|P exploit%25 start>!charm:1|All of it was true, except you
Whole City Asleep|d a3 r7 sleep.5:2 blind.4:2|One lullaby, eleven thousand unlocked doors
Heist of the Century|m x2.6 a2 dispel mpsteal.8 need:none many>coin5|There was a plan, and it had a cake in it
She Took Your Name|m x2.5 silence1:3 atk_down1:3:.4 need:none|You will think of it in a minute
Everything Was Already Gone|p a3 hidden:1 then>&haste:1,coin5|They opened the vault to show it off
Pearls Down the Stairs|g r5 a2 ground:brambles:3 then>!slow:2,!fear:1|Four hundred of them, one at a time
Heart, While I'm Here|d r7 charm.6:2 then>rob|You had left it lying about
`;
