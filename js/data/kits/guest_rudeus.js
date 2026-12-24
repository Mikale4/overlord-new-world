// Rudeus's own classes (data/guests.js): magic without a word, the workshop, and the two demon eyes.
export default `
# gb_silent_caster school:arcane
fireball
Not a Word|s x.75 +8 r7 quick cd3|You were waiting for him to say something
Warm Water|h x.6 +8 r4 matk cleanse|He invented the bath. Nobody has thanked him enough
iceball
Mixed Weather|s x.8 +12 r7 a1 cold wet1:2 slow.4:2|Partly cloudy, with bits in
Practised in the Cot|P matk%9 mpregen%1|The curtains caught fire. The dog took the blame
lightning
Hot Wind|s x.9 +14 r6 a1 fire push1|He uses the same one to dry his hair
Emptied Every Night|P mp%14 mpregen%1|Since he was three. It grew, to spite him
magic_shield
Slippery Slope|d r6 a1 slow.8:2 root.3:1|Wet mud, on a hill, in the dark. He did say sorry
Apology in Advance|P def+3 mdef+4 hp%5|He is on his knees with his forehead on the floor before you have finished being angry
Four Elements, One Hand|P dtype:fire:7 dtype:cold:7 dtype:lightning:7 dtype:blunt:7|He can also peel an orange with the other
No Chant, No Warning|P first+1 opener%14|You did not even see his mouth move
Lecture to Himself|P crit+5 matk%5|Calm down. Breathe. Shoot
Geyser|s x1.2 +28 r7 a1 wet1:3 push1 fire burn.3:2|It had been quite a nice lawn
Wind Under the Boots|b haste:2 eva_up:2 quick|He lands badly, but he lands somewhere else
Stone, Water, Fire, Wind|s x.42 +10 *4 r8|He counts them off on his fingers
Thinks Two Spells Ahead|P echo%15|The third one is a surprise to him as well
Night Study|P thrift%14 int+2|The candle is magic, too. The wax is not
Cautious by Nature|P mdef+5 eva+5 tenacity%15|He has read what happens to the other kind
Frost Pillar|s x1.4 +34 r8 cold frozen.35:1 slow.7:2|From underneath, which is never where you look
Hurricane in a Teacup|s x1.1 +30 r7 a2 lightning slow.4:2|He took it out of the teacup
Quick Hands, Clean Conscience|b empower:3:.3 haste:2|One of those is true
# ga_earth_mage school:arcane dtype:blunt
mud_sink
Bootfuls|d r7 a1 slow.9:2 root.45:2|It goes over the top, and it is cold
Stone From Nowhere|s x1.4 +18 r7 stun.2:1|It is from under you, strictly speaking. He moved it
stone_round
Good Heavy Soil|P matk%7 dtype:blunt:14|He grew vegetables in it. Then he grew this
Stuck Fast|P exploit%16 ail%10|He only ever throws the big one at people who cannot move
stone_slug
Bog Standard|s x1.1 +24 r7 a2 root.6:2 slow.8:2|It is not the best of his bogs
Millstone|s x2 +36 r7 stun.35:1|It used to go round. Now it goes down
Field of Hands|s x1.6 +34 r8 a2 root.6:2 def_down.4:2|They are only mud. They have got a very good grip
Hill, Thrown|s x2.5 +50 r8 a1 push1 stun.25:1|He put it back afterwards, more or less
Set Like Mortar|d r7 frozen.7:1 def_down:3:.3|Give it a minute. There
# gw_quagmire school:arcane dtype:blunt
Everybody Sinks|P ail%22 ailturns+1 matk%10|It comes up to the knee, and the knee is where it starts being serious
Bedrock Temper|P matk%15 def+8 hp%8|It takes a very long time to make him angry. It has taken you a morning
Weight of the World Below|P exploit%24 area%12|You had been standing on it all this time, being rude
It Was a Road This Morning|s x2 +110 r8 a3 root.75:2 slow:2|They have put up a sign. The sign has gone down as well
Swallowed to the Hat|s x3.6 +140 r8 root:2 low.3:1.5|He left the hat, so that somebody would know
Continental Shelf|s x2.8 +120 l10 stun.4:1 push1|There is a cliff there, now. It has a rather good view
# ga_storm_mage school:arcane dtype:lightning
rain_front
Pointed Finger|s x1.5 +20 r9 stun.25:1|Up. Now down
Static|s x.9 +16 r7 bounce3|It is his jumper. It has always been his jumper
dragon_lightning
Barometer Falling|P matk%6 dtype:lightning:14|You can feel it in your teeth
Standing in the Middle|P eva+6 mpregen%2 mdef+4|It is quite still, where he is
Soaked to the Skin First|s x.8 +18 r8 a2 cold wet1:3 slow.4:2|It goes better if you are wet. He is sorry about that as well
Rumble Seat|s x1.5 +30 r8 a1 stun.4:1|You can hear it coming. That is the unkind part
Gale Warning|p a3 haste:2 eva_up:2|Everybody go. Go, go, go
Sky Falls Down the Stairs|s x.55 +14 *5 r9 a1|Bump. Bump. Bump
Thunder for Everyone|s x.95 +34 everyone stun.25:1 uses2|He did ask whether anybody had a headache
Bolt Out of a Blue Sky|s x2.6 +50 r10 crit20|There was not one cloud. He had put them all behind you
# gw_storm_emperor school:arcane dtype:lightning
It Has Been Raining Since|P dtype:lightning:28 mpregen%3|He would like it to stop. It is waiting to see how he feels
Crown of Cloud|P area%26 matk%8|It is raining on everybody except him
Never the Same Place Twice|P echo%28 crit+5|It is allowed to if it wants to
Nowhere Left to Point|s x1.7 +100 everyone stun.35:1 uses2|So he used both hands, and then his head
Seven Days' Weather|s x.8 +36 *4 r10 a2 slow.5:2|They have been in the back of a cupboard, and they are cross
The One That Hit the Dragon|s x4 +150 r10 stun.5:1 ign.25|It has got a name, but he says the name is embarrassing
# ga_water_mage school:arcane dtype:cold
Splash|s x.9 +14 r7 a1 wet1:3|It is only water. So far
Cold Snap at the Ankles|s x1.2 +16 r7 slow:2 frozen.2:1|You were about to step back
Rain First|d r8 a2 wet1:4 slow.5:2 mp9|That is a very good order to do it in
Teacher's Element|P dtype:cold:16 int+1|She was small, and blue, and the best there was
Ninety-Nine Parts Water|P exploit%14 mpregen%1|You are, too. It does help
Cool Head|P mdef+5 tenacity%20|He has put it in a bucket
Icicles off the Eaves|s x.5 +12 *4 r8 pierce slow.4:2|You can get them down with a broom. He does not use a broom
Lake, Freezing Over|s x1.3 +30 r8 a2 frozen.35:1|Listen. You can hear it walking toward you
Mist Off the Water|g self a2 ground:smoke:3 @regen:2|You could hang your washing on it
Solid|s x2 +40 r8 frozen.7:1 wet1:2|You were in the middle of a word
Shattered|s x2.7 +48 r8 blunt low.4:1.35|First the ice, and then the hammer. It is a recipe
Winter in a Bucket|s x1.7 +40 self a3 slow:2 frozen.3:1|He tipped it out
# gw_lord_winter school:arcane dtype:cold
Snow Knows Him|P dtype:cold:26 ail%10|It comes and sits on his shoulder
Hard Winter|P exploit%26 ailturns+1|They burnt the chairs. They burnt the piano
Deep Water, Standing Still|P matk%14 mdef+12 mpregen%2|You would not know how far down it goes
All the Lakes in the Land|s x2.1 +110 r9 a3 frozen.45:1 slow:2|He did the ducks a small stove
One Cold Word|s x3.7 +140 r9 frozen.5:1 ign.25|It was: no
Quiet Snow|p a4 shield:3 ward_fire:4 regen:3|It makes everything look as if nobody had ever been angry
# gb_magical_engineer school:arcane dtype:blunt
Loose Cobbles|d r6 a1 slow.8:2 root.25:1|Mind your ankle
Paperweight|s x.85 +8 r6 stun.12:1|It was on the desk. It was the nearest thing
Tea Break|h x.6 +8 r3 matk @def_up:2 mp8|Tools down. Five minutes
Drawing Board|P int+2 crit+3|He goes back to it a good deal
Hard Hat|P def+4 fort+3 hp%4|It is a bowl. It works, and it is also a bowl
Three Left Over|P thrift%12 mpregen%1|There always are. He has stopped worrying about it
Clay Assistant|u sum:clay_golem:1:4|It holds the other end of things
Tripwire|d r5 root.7:1 slow.7:2 bleed.4:2|He put it there for burglars. He is the only one who has ever fallen over it
Quick Cement|a r5 def_up:3:.35 shield:2|Do not lean on anything for a minute
Do Not Press|s x1 +14 r6 a1 fire push1|There was a sheet of paper, and it was quite clear
Hammer on the Thumb|s x1.2 +18 r5 stun.2:1|Yours. He has done his own often enough
Grit in the Works|d r6 a1 slow.7:2 atk_down.6:2|It is only sand. It gets into everything
Measured by Eye|P acc+7 matk%5|He got it wrong by one, and has never told anybody
Load Tests|P hardy%14 hp%5|He jumped on it. Then he got his sister to jump on it
Gears of Good Stone|P matk%8 atk%8 def+2|They tick
Stone Turret, Mark One|u sum:gun_turret:1:4:stone_turret|It fires pebbles. It does fire them rather hard
Tools of the Trade|b atk_up:3:.2 empower:3:.2 def_up:3|There is one in there for getting the others out of the box
Wall, Hastily|p a2 def_up:3:.35 shield:2|He says that it will not win prizes
Overtime|P momentum%5 mpregen%1|The candle went out at three. He did not
Workshop Habits|P fresh%14 crit+3|Everything has its own hook
Safety Margin|P taken%5 fort+4|Twice what you need. And then twice that
Pebble Storm|s x.32 +9 *5 r8|Put a hundred in at the top and turn the handle
Second Clay Assistant|u sum:clay_golem:2:5|They do not get on
Emergency Ejector|b blink6 @eva_up:2:20 quick|There is a spring under the seat
# ga_armor_pilot school:arcane dtype:blunt
Kick It Till It Starts|b def_up:3:.3 atk_up:2 quick mp10|Third kick. It is always the third kick
Gauntlet Punch|s x1.4 +18 r2 push2|He is not a strong man. The glove is a strong man
Rivets|P def+5 fort+4|Four hundred and twelve. He named the first twenty
Padded Seat|P hp%10 taken%4|He sat on the first one for an hour. There were changes
Fuel Economy|P mpregen%3 mp%8|He has taken out the bit that played music
Pilot's Reflexes|P eva+5 acc+6 crit+3|Left pedal, left pedal, LEFT PEDAL
Lets the Heat Out|s x1.3 +26 self a2 fire blind.5:2|It has to go somewhere. It has gone to you
Walks Through the Barn|s x1.6 +30 r4 a1 push2 stun.25:1|He has paid for the barn
Hammer, String, Bad Language|b regen:3:.08 def_up:3 cleanse|In that order, and then the hammer again
Full Throttle|b haste:3 atk_up:3:.25 empower:3:.25|There is a red line on the dial. It is behind him now
Both Fists of It|s x1.2 +30 *2 r3 stun.3:1|He made them match. It took weeks
Stand Behind the Big One|p a2 fortress:1 def_up:3|There is room for four, and a small dog
# gw_zero_pilot school:arcane dtype:blunt
Burns Like a Furnace|P mp%20 mpregen%4|It drinks a whole river, and then it asks what is for afters
Last One He Dared to Build|P hp%14 def+8 taken%6|There are drawings for another. He keeps them under the bed
Hand and Glove|P atk%14 matk%14 crit+4|He sneezed, and it covered its nose
Zero to Everything|b haste:4 atk_up:4:.35 empower:4:.35 def_up:4 uses2|He says that you leave your stomach behind, and that you do go back for it
Fist of a God, Roughly|s x3.9 +150 r3 push3 stun.4:1|It was based on somebody he had to fight once. He took notes while he was flying backwards
The Ground Gives Up|s x2.2 +110 self a3 stun.4:1 def_down.6:3|He only put his foot down
# ga_stone_gunner school:arcane dtype:blunt
Wind It Up and Stand Back|u sum:gun_turret:1:6:stone_gun|There is a key in its side
Hand-Turned|s x.36 +5 *5 r8|You turn the handle. It does the rest
Lead the Target|P acc+8 crit+4 matk%4|He aims at where you are about to be sorry
Good Gravel|P matk%7 thrift%10|He has it brought up from the river
Gun Drill|P summon%16 crit+3|He says it to them out loud. Load. Turn. Fire
Belt of Shot|P echo%16|It is a belt, and it is also holding up his trousers
Covering Fire|s x.9 +22 cone5 slow.6:2 atk_down.5:2|Run, he said, and everybody but you did
Two Guns and a Low Wall|u sum:gun_turret:2:6:stone_gun|He is behind the wall
Hot Barrel|s x1.7 +34 r8 fire burn.5:2 crit10|You can fry an egg on it. He has
Rattle Them|s x.32 +8 *8 r8|It sounds like a cart of saucepans going downstairs, and it does not stop
Big Slug|s x2.5 +46 r9 pierce ign.3|There is only the one in the box
Crossfire|s x1.2 +30 r8 a1 *2|One from here. One from there. You are in the bit in the middle
# gw_arsenal school:arcane dtype:blunt
Never Run Out|P thrift%30 echo%12 mpregen%2|There is more in the other bag. There is another bag
Every Gun Has a Friend|P summon%40 crit+5|They look lonely on their own
Barrels to Spare|P matk%14 area%12 acc+8|He changes them like shoes
Four Corners of Trouble|u sum:gun_turret:4:7:stone_gun|He asked for a square, and nobody had told him the square was you
A Thousand Rounds of Good Morning|s x.3 +14 *14 r9|The birds have got up and gone somewhere else
Everything, Including the Trolley|s x2.2 +110 r9 a2 stun.35:1 push1|The trolley was the best bit
# ga_figurine_carver school:arcane dtype:blunt
Little Guard|u sum:clay_golem:1:6:little_guard|It salutes. He did not teach it that
Chisel and Tap|s x1.3 +18 r5 def_down.6:3|There is somebody much smaller inside you, and he can see where
Does the Eyelashes|P crit+5 acc+5 matk%5|One hair on the brush. He holds his breath
Shelf Full of Friends|P summon%16 hp%5|At night they turn round to face the door
Varnish|P def+4 mdef+4|Three coats. It brings out the eyes
Made with Love|P cover%8 inspire%5|You can tell. It is mostly in the hands
Knight and Page|u sum:clay_golem:2:6:stone_knight|The page carries the sandwiches
Stand In for Me|a r5 shield:3 guarded:1|It has your face, a bit. It has a braver chin
Stone Paint, Stone Teeth|s x1.6 +30 r6 bleed.6:3 slow.4:2|He should not have given that one teeth
One of Everybody|u sum:clay_golem:3:7:stone_figure|There is one of you. He made the nose kind
A Really Big One|u sum:stone_spirit:1:7:great_figure|It would not go up the stairs, so he lives downstairs now
Broken on Purpose|s x2 +44 r7 a1 pierce|He would never. He would never. He did, though
# gw_stone_legion school:arcane dtype:blunt
Every One Has a Name|P summon%42 inspire%8|And a birthday
Little Carved Scarves|P cover%16 def+6 hp%8|It gets cold on the shelf
The Whole Shelf Marches|P summon%28 matk%12 fresh%14|Left. Left. Left, Gerald
The Shelf Is Empty|u sum:clay_golem:4:8:stone_soldier|There was a noise in the garden like somebody dropping a cathedral, slowly
His Masterpiece|u sum:colossus:1:8:the_masterpiece uses1|It took nine years. It has got her smile
Thousand Little Hammers|s x.42 +18 *10 r7 stun.3:1|They only come up to your knee. That is the trouble
# gb_demon_eyes school:arcane dtype:blunt
clear_sight
One Second Early|b eva_up:3:18 acc_up:3 quick cd4|He is already nodding at what you are about to say
Gun Finger|s x.8 +8 r9 acc10|Bang, he said. It was not only a noise
Left Eye|P eva+6 crit+3|It sees a second ahead. It has seen you trip
Right Eye|P range+1 acc+7|It sees a very long way off. There is a goat
Eyepatch Days|P mdef+5 fort+4|He has to rest them. He says that it looks good, and nobody says anything
Leans Out of It|b guard:2 eva_up:2:20|Your sword went by. He watched it go
Far Pebble|s x1 +16 r10|You were a dot. You are now a dot lying down
Frown|d r7 a1 mdef_down.6:3 atk_down.5:2|He saw how your spell was made. He has seen better
Used to the Headaches|P tenacity%22 hp%6|He keeps a cold cloth in his pocket
Reads the Shoulders|P counter%14 eva+3|It is always in the shoulders
Watches You Breathe|P exploit%10 crit+4|In. Out. There
Knee, Then Elbow|m x1.5 mp need:none stun.25:1 acc12|He was taught that by somebody much stronger, over and over
Around the Corner|s x1.2 +26 r9 sure|He cannot see round corners. He can see you coming out of one
Somebody Is Casting|d r8 silence.65:2|There is a hum. He put his thumb on it
Two Futures|P echo%14 eva+3|In one of them you duck
Both at Once|P range+1 crit+4 eva+4|He goes a little cross-eyed. Do not laugh
Slows Everything Down|P first+1 eva+6|You are all moving through treacle. It is quite peaceful
The Next Thing You Do|b guard:3 haste:2 eva_up:3:15|He has written it down. Do you want to look?
Keyhole, Far End of the Square|s x1.8 +40 r10 crit15|He could see the key
Take Out the Middle|s x1.3 +34 r8 dispel mpsteal.4|It all came down very quietly
Both Eyes Wide|s x1.9 +46 r10 crit15|He will have to lie down in the dark afterwards
Saw It All Go Wrong|p a3 eva_up:3:18 mdef_up:3|So everybody took one step to the left
Headache for Everyone|s x1.2 +38 self a3 blind.5:2 mdef_down.5:2|He has been keeping it to himself until now
# ga_foresight_fighter school:arcane dtype:blunt
Already Not There|b eva_up:3:25 guard:2 quick mp9|You are fighting where he was
Short Punch|m x1.7 mp need:none stun.3:1|He has been told to keep his elbows in
Seen It|P eva+8 counter%14|It is the big swing next, and then you say something
Dance Lessons|P eva+6 run%4 move+1|One, two, three. You are on three. He is on one
Wrist, Not Arm|P atk%8 counter%12 crit+4|Somebody very old and very rude showed him
Lets You Pass|m x1.4 mp need:none push2 @eva_up:2:20|You were in such a hurry. He held the door
Says Where You Will Hit|d r5 atk_down:3:.3 taunt:2|He pointed at the place. You hit it, too. He had gone
Elbow He Saw Coming|m x2 mp need:none acc30 mark.6:2|Yours. And then his
Three Answers|m x.95 mp need:none *3|You had only asked the one question
Second Before the Second|b eva_up:3:30 haste:3 guard:3|It is getting to be quite a crowd in there
Counted Every Blow|m x2.7 mp need:none perill.15 crit15|Forty-one. He gave them back in a lump
Never Where You Left Him|b blink5 @guard:2 @eva_up:3:20 quick|He is behind the pillar. He is not behind the pillar
# gw_untouchable school:arcane dtype:blunt
You Missed on Tuesday|P eva+16 tenacity%25|He remembers it well. It has not happened yet
Every Blow Gives One Back|P counter%35 crit+6|He would call it manners
Walks Between the Arrows|P eva+12 move+1 taken%6|He had his hands in his pockets
Done Before You Began|m x3.6 mp need:none acc50 stun.4:1|The fight was yesterday. He is only here for the paperwork
The Whole Fight, Backwards|b eva_up:4:35 haste:4 guard:4 uses2|He starts with you lying down, and he works out how you got there
Nine Openings|m x.75 mp need:none *6 crit10|There is a tenth, but it would not be fair
# ga_farsight_marksman school:arcane dtype:pierce
The Long Stone|s x1.7 +24 r10 cd2|One stone. A great deal of push
Lie Down and Wait|b acc_up:3:25 crit15 empower:3:.35 still|There is an ant on his nose. He is ignoring the ant
Two Hills Away|P range+2 far%3|You can hear somebody singing. That is him. It keeps his breathing even
Breathes Out First|P crit+9 critdmg+20|And then the finger, and not before
Longer Barrel|P far%6 matk%4|He built it out of drainpipe and hope
Wind, Drop, Goat|s x1.9 +34 r10 ign.3 sure|He allows for the wind, and he allows for the drop, and he waits for the goat
Spotter's Mark|d r10 mark:4 mdef_down.7:3|Him, with the hat
Knocks the Hat Off|s x1.4 +26 r10 atk_down.8:3 fear.4:1|He could have gone lower. He would like you to think about that
Heavier Stone|s x2.8 +54 r10 push2|It was the size of a bread oven. It may have been a bread oven
Second Barrel|s x1.4 +36 *2 r10|In case you had friends. In case you had one very large friend
Line Them Up|s x2 +44 l10 ign.25|They were kind enough to queue
Still There?|s x1.8 +40 r10 low.4:1.8|He looked again, and you were, a bit
# gw_horizon_breaker school:arcane dtype:pierce
Curve of the World|P range+2 far%8|There is a slight bend. He allows for it
One Shot a Day|P crit+12 critdmg+50|He has it with breakfast
Everything Behind It|P matk%16 ign%22|Shoulder, stone, hill, a fairly long childhood
Less Horizon|s x5 +190 r10 ign.4 cd6|There was a tower on it. There was a bit of it for the tower to be on
Out the Far Side|s x3 +130 l10 ign.35 push1|They found the stone in the next country. It was still warm
Morning Star, Falling|s x2.6 +120 r10 a2 fire stun.4:1|He had sent it up at bedtime
# ga_magic_disruptor school:arcane
Takes Out the Bit That Matters|d r8 dispel silence.6:2 mp11|It was only a small bit. It went ping
Wrong Note|s x1.3 +18 r8 silence.35:2|He hummed along with your chant, a half tone off
Studied Under a Dispeller|P mdef+7 resist:arcane:20|He got it thrown at him daily, for a year, in a corridor
Tuning Fork|P crit+4 ail%14|He taps it on your staff
Reaches In|P ign%10 mpregen%2|It is a bit like getting a ring out of a drain
Static on the Line|d r8 a2 mdef_down.7:3 silence.35:1|Could you say that again? No, it has gone
Borrowed, Thank You|s x1.5 +30 r8 mpsteal.7|He will bring it back washed
Jams the Gears|s x1.6 +30 r8 delay.4 slow.7:2|He put a spoon in it
Undone at the Buttons|s x2.1 +40 r8 dispel mdef_down.8:3:.35|You had got to the last word, too
Nobody Casts for a Minute|d self a3 silence.7:2 mdef_down.6:2|He would like everybody to look at the fire exit
Turned Around in the Air|s x2.5 +46 r9 arcane ign.3|It was yours. It still has your name on it
Magic, With the Magic Out|p a3 mdef_up:4:.45 ward_arcane:3 cleanse|It comes through the other side as a light breeze
# gw_spell_eater school:arcane
Not Had Lunch|P mpregen%5 mp%15|Is that a fire spell? He does like them a bit burnt
Tastes Like Lightning|P resist:arcane:35 resist:lightning:35 resist:fire:35 mdef+10|With a squeeze of lemon
Nothing Left on the Plate|P matk%14 exploit%16|You raise a family on turnips, you learn to finish what there is
Swallows It Whole|s x3 +130 r9 mpsteal1 dispel silence.6:2|He dabbed at the corner of his mouth
Second Helpings|s x2 +90 r9 a2 mpsteal.6 silence.5:2|He did look round to see whether anybody else wanted it
A Very Quiet Evening|d everyone silence.75:2 dispel mdef_down.7:3 uses2|You can hear the clock. You can hear the next street's clock
`;
