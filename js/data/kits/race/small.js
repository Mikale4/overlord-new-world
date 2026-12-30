// What a dwarf, a goblin and a werewolf learn in the sixteen base classes that nobody else does (data/racekits.js): four
// lines to a class, its first skill, its first passive, its later passive and its great skill.
export default `
# dwarf
martial
Headbutt, Obviously|m x1.15 blunt stun.12:1 big>x1.2|It is the right height for it
Low Down and Heavy|P def+2 still>steady|You cannot throw it. Four people have hurt their backs
Miner's Knuckles|P when:unarmed ign%8 blow4>!def_down:2|They are the same colour as the rock, and the rock gave up first
Goes Through the Floor|m x1.9 a1 blunt ign.3 hit>!slow:2|There was a cellar under there. Now it is all cellar
ranger
Bolt With a Rune on It|r x1.1 blunt push1 steel>x1.25|It says, sorry about this
Sees in the Seam|P acc+3 night%5 immune:blind|There is black, and there is black with something in it
Counts the Echoes|P first+1 still>next15|One for the wall. One for the back wall. One for the fellow who is standing in the way
Bring the Roof Down|r x1.6 a2 blunt slow.5:2 steel>x1.3|You do not aim at them. You aim at the thing that is holding it all up
knight
Anvil Step|m x1.1 blunt @def_up:2 still>x1.15|Four hundredweight, and it has put its foot down
Rune on the Rivets|P when:armoured def+2 spelled>ward_fire:1,ward_lightning:1|There is one on every one of them, on the inside, where only you know
Born in a Helmet|P taken%3 fort+3 armour|It came off once. Everybody was very polite about it
The Door of the Mountain|b fortress:2 shield1:2 then>&ward_blunt:2|It has not been shut since the dragon. It still shuts
warrior
Pick and Shoulder|m x1.3 pierce steel>x1.3 def_down.3:2|There is a trick to rock. This is the trick
Beard Like a Doormat|P hp%7 hurt.15>shield:1|Something is stuck in it. It is an arrow. It may be last week's
Book of Grudges|P study%5 critted>grow10:atk:4|It has a page for you now, and there is plenty of room on it
Timber the Pillar|m x2.4 blunt a1 stun.25:1 big>x1.2|They are holding up the hall, those. They were
swordsman
Hammer-Hand Cut|m x1.35 blunt ign.15 steel>!def_down:2|You can call it a sword if you like. You swing it like the other thing
Forged It Yourself|P when:sword dmg+1 crit+3 def+1|You know exactly where it is soft, and it is not soft anywhere
Folded Nine Times|P when:sword ign%8 blow3>dmg30|You were going to stop at seven, and then you had another ale
Red From the Forge|m x2.1 fire burn.6:3 steel>x1.25|You did not wait for it to cool. There was not the time
lancer
Short Legs, Long Pole|m x1.25 r2 def_down.4:2 @guard:1|There is a joke about it. Everybody who tells it is standing just inside the reach
Tunnel Rank|P when:pole trait:zoc cover%6|It is two wide and six deep, and there has only ever been the one way in
Rooted Like Bedrock|P when:pole rooted%8 def+2|You are not in the way. The rest of the mountain is in the way
Shaft Collapse|m x1.7 r3 l3 blunt stun.25:1 hit>!ground:smoke:1|Props first. Then everything that the props were for
thief
Lifts the Hinges|m x1.05 blunt need:edged steal steel>x1.4|You do not pick a lock. You ask yourself who made this, and then you laugh
Nose for Gold|P gild%4 crit>coin12 acc+2|You can smell it through a wall. You can smell which wall
Pockets With Rivets|P def+2 gild%3 dodge>shield:1|Nothing goes out of there, once it has gone in
Down the Chimney With a Crowbar|m x2.2 need:edged blunt blind.4:1 kill>coin80|It was the only way in that was your shape
arcane
Rune, Struck Once|s x.8 +7 r5 blunt then>ward_blunt:2|You write it on the air with a hammer
Carved, Not Spoken|P mp%6 def+2 tenacity%8|You cannot forget a stone. You can only drop it on your foot
Every Word Has a Weight|P matk%5 cast4>!slow:2|That one is about a pound and a half
Nineteen Runes, All at Once|s x1.6 +30 r6 a1 fire def_down.5:3 then>shield:2|There is somebody's name in it. It is not anybody's you know
black
Coffin Nail|s x.75 +7 r5 pierce negative root.3:1|There are seven to a lid. You kept the last one back
Deep-Hall Dead|P mdef+3 matk%4 matefall>shield:2|They built the hall. They do not see why they should leave it
Debt With Interest|P matk%5 hurt.3>!wither3:def|It is written down. It is all written down, and there is a column for you
The Mine That Was Closed|s x1.5 +30 r6 a1 negative fear.35:1 slow.6:2 then>shield:2|They bricked it up with the lamps still burning on the other side
red
Spark Off the Anvil|m x1.2 lightning mp steel>x1.3|One for the iron, and one for you
Smith's Two Hands|P atk%4 matk%4 when:armoured|One of them holds it, and the other one tells it what it is
Hammer Rune, Shield Rune|P bless>shield:1 int+1 def+1|The left one is older. The right one is better spelt
Into the Trough|m x2 cold mp burn>x1.4 frozen.15:1|It screams, for a bit, and then it is a sword
cleric
Ale and Bandage|h x.75 +8 r3 @def_up:1 me>regen:2|One for the outside, and one for the inside, and one for the healer
Faith Like Masonry|P heal%7 def+2 near.2>&def_up:1|One stone, and then one stone, and then one stone
Saint of the Long Shift|P heal%6 every3>&sp5|There is a small lamp in front of him, and there is always oil in it
Hearth of the Deep Hall|h x.7 +20 self a2 then>&def_up:3,&ward_cold:3|There is a chair for everybody, and it is the right height, for once
druid
Pebble, Then Boulder|s x.8 +6 r5 blunt hit.5>!def_down:2|You only have to start them off
Listens to the Rock|P wis+1 def+2 every4>def_up:2|It is not saying very much. It has been a quiet million years
Moss and Iron|P natk%6 when:armoured def+3|It grows on you, if you stand still, and you do stand still
The Mountain Gets Up|u sum:stone_spirit:1:6 then>shield:2,&def_up:2|You knocked. You had been told not to knock
seer
Reads the Crack|s x.75 +6 r6 blunt def_down.4:2 steel>surecrit|It goes down there, and round there, and then, in about a minute, it goes there
Old Surveyor|P acc+3 def+1 at2>!mark:3|There is a pencil behind the ear. There is another one behind the other ear
Weighs It in the Hand|P matk%5 foebuff>!def_down:2|It is wrong by a hair. Somebody is going to be sorry
Vein of Starlight|s x1.6 +30 r8 l8 lightning mdef_down.5:2|It runs right down through the roots of the world, and you put a pick in it
bard
Work Song|s x.85 +5 r5 blunt slow.3:1 then>&sp5|It has got a hammer in it, on the second beat
Bass From the Boots|P pres%5 def+2 bless>&steady|You do not hear it. The plates hear it
Mug Percussion|P pres%6 every2>sp4|It is empty. That is what gives it the note
Ballad of the Broken Gate|p a3 def_up:3 empower:2 me>&shield:2|They all died in it. It is a very cheerful tune
alchemist
Lamp-Oil Special|s x.8 +7 r4 fire burn.4:2 steel>!def_down:1|It is for lamps. It is not only for lamps
Iron Constitution|P con+1 resist:poison:25 mended>def_up:1|You drank it. It was not for drinking. You had another
Proof Spirit|P thrift%6 at3>rage:2|It is what is left when you have taken out everything that is good for you
Black Powder and a Short Fuse|s x1.5 +30 r5 a2 fire stun.2:1 push1|It is a short fuse because the long ones are for people with long legs
engineer
Catches the Rivet|s x.85 +6 r5 fire burn.4:2 steel>def_up:2|Catch
Over-Engineered|P def+2 fresh%5|It would hold up a bridge. It is a hat
Rune-Fed Boiler|P mpregen%1 every3>empower:1|It has been boiling since your grandfather lit it
Brass King on Wheels|u sum:brass_golem:1:6 then>&def_up:2|It has got a crown on, and it has a whistle, and it does not have any brakes

# goblin
martial
Bites the Ankle|m x1.1 bleed.45:3 big>x1.25|You are down there anyway
Hard to Hit, Small|P eva+5 big%5 near.25>slip1|They keep swinging at where somebody would be
Fights in a Heap|P when:unarmed pack%6 crowd%4|There were six of us and one of them, and somehow you were on the bottom
Everybody Jump on That One|m x.55 *5 pack>x1.2 hit>!slow:1|He is only big until he is lying down
ranger
Rusty Little Arrow|r x1 fester.35:3 poison.3:2|You found it. It was in somebody
Shoots and Runs|P eva+3 crit>stride2|You do not wait to see. You can hear that it went in
Out of the Bushes|P opener%10 still>hidden:1|It was a bush. It was giggling, though
All the Arrows We Stole|r x.45 *6 miss>coin10|Not one of them matches
knight
Dustbin Lid|m x1.05 blunt push1 crowd>shield:1|It says property of somebody on it. It was somebody's
Armour That Nearly Fits|P def+2 dodge>def_up:1|There is a good bit of room in there. You can turn right round in it
Brave Because You're Watching|P def+1 mate.3>next20,taunt:1|Did you see? Did you see that one?
Shield Wall, With Gaps|p a3 def_up:2 eva_up:2 then>&next20|There are gaps. We come out of the gaps
warrior
Hits It With the Thing|m x1.35 blunt crit>stun.3:1|It is a sort of a stick. There is a sort of a rock on it
More of Us Coming|P few%7 matefall>haste:1|There are always more of us coming. That is the whole of the plan
Mean Little Streak|P small%8 crit+3|They were already on the floor, so it seemed a shame to waste it
Chief's Big Day|m x2 a1 @rage:2 crowd>x1.25|He got a new hat for it, and everything
swordsman
Stolen Sword, Stolen Swing|m x1.2 then>copy crit10|You watched him do it. Then you had his sword
Under the Guard|P when:sword ign%8 big%6|There is quite a lot of room down here
Won't Fight Fair|P when:sword exploit%8 near.2>!blind:1|There was a rule about it. We ate the rule
Stab, Stab, Run Away, Stab|m x.7 *4 need:sword then>slip3|It is the running away that they do not practise
lancer
Boar-Rider's Poke|m x1.2 r2 run>x1.3 then>stride1|The boar had its own ideas
Pointy End Out|P when:pole counter%12 eva+2|We all stand together, and we all shut our eyes
Longer Than You Are|P when:pole dmg+1 big%8|The stick is twice as big as you, so that is three of you
Wolf-Back Charge|m x1.9 c7 pack>x1.2 hit>sum:wolf:3|You fell off. The wolf did not
thief
Grubby Fingers|m x1 need:edged steal crit>coin30|It is yours now. It has got your thumb on it
Fits Through the Cat Door|P eva+4 moved3>free|The cat was very surprised
Nobody Counts the Goblins|P crit+3 matelow>hidden:1|There were seven of them. There were. There were seven
Take It All and Leg It|m x1.6 need:edged a1 steal then>slip3,haste:1|The spoons! Get the spoons!
arcane
Spell We Found|s x.75 +8 r6 fire luck1.4:.85 miss>next40|It was wrapped round a fish
Can Nearly Read|P int+1 mp%6 foecast>next20|That is an A. That is a different A
Chews the Chalk|P matk%5 kill>mp10|You can taste which bit is the magic
The Big Bang Page|s x1.6 +30 r5 a2 fire hp.06 miss>free|It has a picture of a man with no eyebrows on it
black
Snot Curse|s x.7 +6 r5 poison atk_down.4:2 clean>x1.2|You do not want to know how it is done. You will find out
Hangs About Graveyards|P matk%5 foefall>coin8|There is a lot of good stuff that people are just throwing away
Spits in It|P ail%6 curse.2>!fester:2|It is not in the recipe. It helps
The Nasty Old Drum|s x1.4 +26 self a3 negative fear.5:2 then>&atk_up:2|Do not ask what the skin is. Do not ask whose
red
Poke and Fizz|m x1.1 fire mp luck1.35:.9|There is a poke, and then there is a wait, and then there is a fizz
Two Bad Ideas at Once|P matk%5 atk%5 miss>soon15|One of them is bound to work, if you do not think about it
Shiny Red Hat|P gild%4 int+1 bless>eva_up:1:15|You took it off a wizard. It has got some of the wizard in it
Runs In Screaming, On Fire|m x1.8 c5 fire mp burn1:3 hp.05|It is not clear if this was on purpose
cleric
Licks It Till It Stops|h x.75 +6 r1 me>&hp4|It works on dogs
Small God of Lunch|P heal%7 foefall>&hp2,sp3|You leave it a bit of whatever you had. It is not proud
Whole Warren Looks After You|P healed%12 heal%4 matefall>&regen:2|Someone has got your feet. Someone has got your head. Nobody has a plan
Pile of Blankets, Pile of Goblins|h x.65 +16 self a2 then>&steady,&def_up:2|There is somebody's elbow in it, but it is very warm
druid
Throws a Wasps' Nest|s x.7 +7 r5 a1 poison poison.4:2 blind.25:1|They are not on anybody's side. They are just nearer to you
Wolf Pups in the Straw|P wis+1 pack%4 summon%8|There were nine of them, and then there were nine of them and you
Mushroom for Every Occasion|P natk%5 heal%5 cursed>next20|The red ones are for parties
Here, Boy!|u sum:wolf:3:5 then>&haste:1|All of the boys came
seer
Throws the Chicken|s x.8 +5 r6 slash mark.4:2 luck1.3:.9|It lands on its feet, or it lands on yours
Something Bad Under the Bed|P first+1 eva+2 mdef+1|You always look. You have always been right
Shouts What Is Coming|P acc+3 mate>~eva_up:1:10|Left! No! The other left!
Worst Luck in the World|s x1.5 +28 r7 matk mark1:2 luck1.6:.8 crit>coin40|You had a lot of it saved up, and now it is theirs
bard
Song About Your Mother|s x.8 +6 r6 taunt.6:1 mark.35:2|It has got nine verses, and there is a dance
Pan and Spoon|P pres%5 miss>!def_down:2|It is a very good pan. It is a terrible spoon
Loud for Our Size|P pres%6 few%5|You could hear it in the next valley. They thought that there were hundreds
The Goblin Anthem|p a4 atk_up:3 haste:1 grave>&rage:2|Everybody sings a different one. That is the anthem
alchemist
Mystery Jar|s x.8 +7 r5 acid luck1.4:.85 clean>x1.2|It says do not on it, and then the label is torn
Eats the Evidence|P con+1 thrift%5 hurt.15>hp4|It was poison. It was fine. It was a bit poison
Finders Keepers|P kill>free,coin10 int+1|There was half a bottle in his other pocket
Whole Shelf, One Throw|s x1.2 +28 r5 a2 poison burn.4:3 slow.4:2 poison.4:3|You were told to bring back one. You did not say that you could count
engineer
Sharp Bits on a String|m x.6 *2 need:none bleed.4:2 pull1|You throw it, and then you pull it, and then somebody shouts
Built From What Fell Off|P dex+1 foefall>shield:1|It was his helmet. Now it is a knee
Hides Behind the Barrel|P eva+3 when:ranged far%3|It says danger on it. That is so that nobody will look behind it
It Wasn't Meant to Do That|s x1.4 +32 r6 a2 fire push2 hp.05 miss>ready|It was a kettle, this morning

# werewolf
martial
Claw, Claw, Shoulder|m x.6 *2 slash bleed.35:3 bleed>x1.2|There are three things coming at you, and you looked at the first one
Smells the Fear on You|P crit+3 curse.3>next15|It is quite strong. It is a bit like pears
Changes in the Middle of It|P when:unarmed low>rage:3,hp12|There was a cracking noise, and it was not one of yours
Throat of the Moon|m x2.2 slash bleed1:3 steal.25 night>x1.3|It is very quick. It is the only kind thing about it
ranger
Runs It to a Standstill|r x1.1 slow.4:2 run>x1.3|You could have shot it from there. You wanted to run
Nose Like a Lantern|P acc+4 night%4 immune:blind start>!mark:2|You came by the bridge, and you had onions, and you are frightened
Never Lets It Rest|P study%5 regen%1|It can stop for a drink. Then you will have it
The Pack Comes Round Behind|r x1.7 crit15 pack>x1.2 hit>sum:wolf:3|There was one of them on the hill. You were meant to see that one
knight
Snarl Behind the Visor|m x1.15 fear.25:1 taunt.4:2|They thought it was a man in there
Plate Over Fur|P def+2 regen%1 mended>next15|The straps have all been let out, twice
Guards the Litter|P matelow>next50,haste:1 mdef+2|You do not have to be told which ones are yours
Stands Over the Fallen|m x1.7 a1 self @regen:3 grave>x1.4|Nobody is dragging anybody out of here tonight
warrior
Bone Cracker|m x1.35 blunt bleed.4:3 def_down.25:2|The good bit is on the inside
Heals Ugly|P regen%2 hurt.2>def_up:1|It has closed. It has closed a bit crooked
Red in the Teeth|P drain%4 kill>hp8 hit.15>regen:1|It is not your blood. It is not all your blood
Off the Chain|m x1.8 a1 slash @rage:2 bleed>x1.25 night>steady|There was a chain. There was a good reason for the chain
swordsman
Sword in One Hand, Claws in the Other|m x1.05 need:sword bleed.4:3 then>leech4|You looked at the sword. Everybody looks at the sword
Hackles Up|P when:sword counter%10 near.25>grow3:atk:4|They were watching the blade. They should have been watching the ears
Moon on the Steel|P when:sword night%9 crit+3|It fills up, along the edge, till it is spilling over
Howling Cut|m x2 sonic fear.4:1 kill>&haste:1|It is the steel that is making that noise. It is mostly the steel
lancer
Boar-Hunter's Set|m x1.25 r2 big>x1.2 @guard:1|You have been on the other end of one of these. That is how you know
Paces the Line|P when:pole run%4 move+1|Up, and down. Up, and down. It is worse than the growling
Long Reach, Longer Arms|P when:pole crit+4 crit>!bleed:2|Your sleeves have never once come down as far as your wrists
Leaps the Spear Wall|m x2 c6 bleed.5:3 crowd>x1.25 then>!fear:1|They had not thought about up
thief
Silent on Four Feet|m x1.1 need:edged behind bleed.3:3|There were two feet a moment ago
Moon Shadow|P night%6 eva+3 kill>hidden:1,stride2|There is a cloud coming over. That will do
Knows Which One Is Weak|P small%6 exploit%5 acc+2|There is always one. It is limping, or it is pretending not to
In Through the Window, Hungry|m x2 need:edged steal.35 night>x1.25 bleed1:3|It is a full one tonight. You told them to put up the shutters
arcane
Moonlit Bolt|s x.8 +6 r6 cold night>x1.3 slow.25:2|It is the same colour as the snow, and it moves in the same way
Beast That Reads|P matk%4 regen%1 mp%4|There are teeth marks in some of the harder ones
Counts to the Full Moon|P every4>empower:1,mp5 night%4|You do not need the almanac. Your gums itch
Silver Fire|s x1.5 +28 r7 a1 fire bleed.4:3 night>hp12|It burns you as well. You find that you do not mind it
black
Curse in the Blood|s x.7 +6 r5 bleed.6:3 bleed>x1.25|It was in your grandmother as well
Bitten, Not Born|P drain%3 matk%5 cursed>next20|It was only a small bite. You were going to say something about it
Hungry Familiar|P matk%5 summon%8 kill>&hp4|You think that it is a dog. It has never said that it was a dog
The Night They All Changed|s x1.5 +28 self a3 negative fear.4:2 night>x1.3 then>rage:2|There had been twelve of them round the table
red
Flame Between the Teeth|m x1.15 fire mp bleed.4:3 burn>hp6|It does not hurt if you keep on breathing out
Wild Hand, Learned Hand|P atk%5 matk%3 crit>regen:1|One of them wants to write it down. The other one wants to eat the pen
Runs While Casting|P move+1 moved4>mp4|You think better at a run
Red Moon Rising|m x1.75 fire mp bleed.5:3 night>&atk_up:2,empower:2|It is much too big, and it is the wrong colour, and it is all for you
cleric
Licks the Wound Clean|h x.75 +7 r1 cleanse then>~regen:2|You would rather that nobody said anything about it afterwards
Prays at Moonrise|P heal%6 regen%1 moved3>&hp2|On the roof, for the most part, and not altogether in words
Leader of the Strays|P heal%5 cover%5 matelow>&regen:2|None of them has anywhere to be, so they are here
Howl for the Living|h x.6 +18 self a3 night>&haste:1 then>&regen:2|One of them answers, and then all of them answer. You count
druid
Sets the Wind on Them|s x.75 +6 r6 slash bleed.35:3 run>x1.3|It has got claws in it. It is that sort of a wind
Two Legs, Four Legs|P natk%5 atk%5 regen%1|It is not a question of which. It is a question of when
Run With Us|P bless>&stride1 summon%10|You only have to say it once, and you do not have to say it in words
Old Grey Mother|u sum:dire_wolf:1:7:Old_Grey_Mother then>&regen:3|She is as big as a cart. She remembers you when you fitted in her mouth
seer
Hears It in the Grass|s x.75 +6 r7 pierce sure run>free|One ear. It is only the one ear that moves
Wolf-Hour Dreams|P night%5 mdef+3 critted>eva_up:2|You are running, and there is snow, and somebody is running next to you
Scent of Tomorrow|P acc+3 foecast.3>next20|It is raining there. There is smoke, and there is a horse, and you
Eye of the White Moon|s x1.6 +30 r8 mark.6:3 night>x1.3 then>&regen:1|It sees you. It has always seen you
bard
Low Growl, Long Note|s x.8 +6 r5 fear.25:1 bleed>x1.3|It is one note. You feel it in the bench
Sings to the Moon|P pres%5 night%5 regen%1|It has never once sung back. That is not why you do it
Answering Howl|P pres%5 mate.35>&next15|There is somebody out there who knows this one
Chorus of the Long Winter|p a4 regen:3 atk_up:3 night>&haste:1 then>&steady|Nobody is hungry while it lasts
alchemist
Wolfsbane, Carefully|s x.8 +6 r5 poison poison.4:3 night>x1.2|You wear gloves. You wear two pairs of gloves
Can Smell What's in It|P acc+3 int+1 resist:poison:20|Honey, and a sort of a mushroom, and somebody's plans for you
Something for the Itch|P regen%2 dot%6|One spoonful, in the three days before
The Full-Moon Flask|b rage:3 regen:3 night>&rage:1 then>hp10|There is a reason that it has two corks and a padlock
engineer
Bear Trap, Thrown|s x.85 +6 r4 pierce bleed.5:3 root.2:1|You know how they work. You have got one still on, a little bit
Chews Through the Wires|P dex+1 near.25>!bleed:2|It needed to be shorter anyway
Collar With the Lock Off|P hp%4 low>haste:2,rage:1|It was a very good lock. You had made it for yourself
Hound of Brass and Teeth|u sum:clay_golem:1:6:Brass_Hound then>&next20|It is the only dog that does not growl when you come in
`;
