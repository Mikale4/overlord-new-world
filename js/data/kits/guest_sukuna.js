// Ryomen Sukuna's own classes (data/jujutsu.js says how they open one another; data/guests.js puts them in his tree).
// The first of each three is what he takes when nobody chooses for him: his techniques as they were given to him. The
// lines that are only an id (k_...) are the ones he shares with every sorcerer: they are written in guest_gojo.js.
// What a class teaches outright, beside the three to choose from (data/jujutsu.js gives). The owner's rule: "Once you're
// in the Maharaga class, you get him." And the tenth level's: "Maharaga should automatically start on the field once that
// class is maxed." (rpg/combat.js generalStands; what its card says: STANDS below)
export const GIVEN = {
  ga_mahoraga: ['Mahoraga|u sum:jj_general:1:99 r5 uses1 then>!fear:1 fx:gate:holy|He has never once been tamed, by anybody, before this. He is standing behind Sukuna, with a wheel turning over his head', 'Already Here|P|Nobody called him. He was there when you came round the corner, and he had been there for some time'],
};
export const STANDS = 'k_already_here';
export const STANDS_TEXT = ['You no longer have to call Mahoraga. He is on the field beside you when a battle begins, and it costs you no turn and no MP.', 'It is still once a battle: if he is killed, you cannot call him again in that battle.'];
export default `
# gb_curse_sorcerer school:arcane
Cursed Reinforcement|b atk_up:3 def_up:3 quick then>hp4 fx:rage:curse|He has only stood up straight. The boards have started to go under him
Sizes Up the Meat|d r6 mark:2 fear.25:1 mp6 then>next20 fx:gaze:curse|A bit lean. A bit old. It would do in a stew
Cracks His Knuckles|b haste:1 empower:2:.25 then>surecrit,steady fx:power:curse|It has been a long time since he had hands. He is trying them on
King of Curses|P matk%5 near.3>!fear:1|There was a time when they left offerings at the gate, so that he would not come out of it
Bored of You|P opener%8 kill>soon20|He had hoped for a little more. He generally has
Thousand Years in a Box|P hp%5 turn>mp2|Twenty of them, in point of fact, and he remembers who wrapped every one
k_rapid_approach
Drags You by the Hair|s r4 x1.15 blunt pull2 hit>!late10 fx:chains:curse|There is a wall that he would like you to meet
Back of His Hand|s r1 x1.3 blunt push2 crit10 low.4:1.3 fx:hammer:curse|He was not looking at you. He was talking
Four Eyes Open|P acc+5 far>eva_up:1|Two for you, one for the door, and one for whoever is behind it
Nobody Said That You Could Stand|P crit>!slow:1 critdmg+8|You looked at him from up there. It will not happen twice
Generous, for Once|P duel%7 hit.15>!def_down:1:.2|He will let you go first. He will even keep his hands down
k_point_blank_barrage
Spits It at You|s cone4 x1.3 negative burn.3:2 many>mp5 fx:breath:curse|It is hardly a technique. It is mostly contempt
Throws the Roof|s r6 a1 x1.35 blunt stun.3:1 fx:meteor:earth|There was a temple under it. He has never got on with temples
Enjoying Himself|P momentum%3 hurt.3>empower:1:.15|He has started to laugh. That is not a good sign for the street
No Heirs, No Equals|P lone%8 alone>mp3|Somebody once told him that he must be lonely. He is still thinking about how funny that was
Eats What He Kills|P reap%4 kill>hp5,cleanse|He is quite serious about it. He used to have a man for the sauces
Laughs It Off|b cleanall atk_up:2 then>taunt:1 fx:rage:blood|You have put a hole in him. He has looked through it
Binding Vow|b hp.1 empower:3:.4 then>cool1,mp8 fx:chains:curse|He gives something up, and gets more than it was worth. He has never yet made a bad bargain
Knows a Trick Like That|s r5 x1.35 then>!copy fx:orb:curse|He watched you do it once. He does it better
k_black_flash
Your Head Is Too High|s self a3 x1.6 slash root.4:1 full>x1.25 fx:slash:curse|He dislikes having to look up. He has made it so that nobody has to
Twentieth Finger|s r2 x1.9 negative steal.3 kill>grow6:pow:3 fx:reaper:curse|It tastes of soap, and of the end of the world. That makes all of them

# ga_sukuna_reverse school:arcane
k_reverse_cursed_technique
Puts His Own Head Back|h self x1.6 +40 matk me>x1.4 then>atk_up:1:.2 fx:heal:blood|He holds it on with one hand until it has taken. He goes on talking
Hand Grown in Mid-Swing|b regen:3:.06 empower:2:.2 then>soon15 fx:power:blood|It was not there when the blow began
Nothing You Do Stays Done|P regen%2 hurt.2>hp3|You worked very hard on that cut. It has gone
Heart Is Optional|P immune:bleed low>hp12,empower:2:.2|He took it out once, to make a point in an argument
Heals Out of Spite|P healed%10 critted>regen:2|He would not have troubled, only you had looked so pleased
k_soul_repair
Borrows a Pint|s r4 x1.4 negative steal.5 half>x1.2 fx:drain:blood|You were not using it. In a moment you will not be using any of it
Keeps You Going a Little Longer|s r3 x1.5 fester:2 hit>!stretch1 fx:heart:curse|He mended you, exactly as far as it would still hurt
k_rebuild_the_vessel
Lends You a Leg|a r4 regen:3 atk_up:2 then>&ward_negative:2 mp11 fx:healrain:blood|It is not kindness. He has not finished using you
Turns It Outward|s r3 a1 x1.5 holy burn.5:2 vs:undead:1.6 fx:burst:holy|He can do the gentle sort too. He does it the way that other people throw plates
Saw You Do It Just Now|P foecast>grow3:mdef:4|One look at how the thing was put together, and it does not work on him any more
Burnt Out, Lit Again|P fresh%6 every4>ready|The part of him that did it is ash. He has scraped it out and grown it again
Does Not Share|P killheal%6 kill>purge|There was somebody else in the room who was dying. He stepped over them

# ga_sukuna_amplification school:arcane
k_domain_amplification
Reaches Through It|s r1 x1.45 blunt ign.35 hit>!strip fx:implode:curse|There was something between you. He has his arm in it up to the elbow
Coat of Nothing|b ward_arcane:2 ward_fire:2 atk_up:2 then>steady fx:veil:curse|It looks as if he were standing behind old glass
Beneath a Technique|P matk%4 def+3 hit.2>!mdef_down:1:.2|He has put his own away. He finds that he can do it with only his hands
Found the Way Past It|P ign%6 foebuff>!def_down:2:.2|Nobody touches that man. He thought about that for a bit, and then he touched him
Unimpressed by Fire|P resist:arcane:10 spelled.4>!silence:1|You practised that for years. It has gone out against his chest
k_disrupt_technique
Breaks the Casting Hand|s r1 x1.5 blunt silence.5:1 atk_down.7:2 fx:hammer:curse|You need eight fingers for that sign. You have got six
Closes His Fist on the Light|d r5 a1 dispel blind.4:2 then>mp6 mp14 fx:fallen:curse|You had a halo a moment ago. He has it now, and it does not suit him
k_counterpressure
Straight Through the Barrage|s r5 x1.45 blunt then>close,steady fx:swift:curse|It was all landing. He did not seem to be told
Shuts Every Mouth but His|d r5 a2 silence.7:2 fear.2:1 delay.15 mp15 fx:voice:curse|He was going to say something. He does not care to be talked over
Fair Fight, He Calls It|P duel%9 cursed.5>cleanse|No tricks, no techniques, no friends. He has only got the four arms
Thick as a Fingernail|P taken%4 spelled>grow2:mdef:5|That is all that there is of it. You will not be getting through it today
Wears You Thin|P acc+3 blow3>!wither6:mdef:4|He keeps one hand on you. What you had wrapped round you is beginning to give

# ga_sukuna_simple school:arcane
k_simple_domain
Would Not Stoop to It|b guard:1 shield:1 crit20 then>taunt:1 fx:moon:curse|He says that it is for weaklings. He is doing it rather better than any weakling ever has
Line in the Dust|g r3 ground:unholy:3 then>guard:2 mp7 fx:sigil:curse|You were told not to step over it. You will find out why in a moment
Heian Manners|P def+3 step>!atk_down:1:.15|One waits at the edge of the mat until one is asked. One does not walk up
Weaklings' Invention|P mdef+3 cursed>mdef_up:2:.2,mp3|Somebody made this up because of him. He is a little touched
His House, Wherever He Stands|P tenacity%14 blow4>steady|Kindly wipe your feet
k_compressed_barrier
Hollow Wicker Basket|b mdef_up:3:.4 fortress:1 cleanall fx:strings:curse|It is older than the other way. He holds the sign with one pair of hands, and hits you with the other
Second Pair of Hands|b shield:2 atk_up:2 then>free,soon10 fx:ward:curse|Two of them are praying. You ought to be watching the other two
k_falling_blossom_emotion
Walks Out of Yours|b blink5 mindward:2 ward_holy:2 then>surecrit fx:gate:curse|You had shut him in. He has found where you shut it
Breaks It From the Inside|s self a3 x1.7 slash dispel then>&purge fx:erase:curse|It was a very handsome barrier. It had a sky in it
Counts the Ways Out|P eva+3 outnum>eva_up:1:15|There are nine. He will not be needing them. You might
Barrier Has Teeth|P thorns%10 hurt.3>!dmg18:slash|You leaned on it. It has bitten you
Patience of a Statue|P rooted%8 still>empower:1:.2,hp2|He can sit very still for a very long time. He has had the practice

# gw_sukuna_domain school:arcane
Malevolent Shrine|s self a5 x.95 *3 slash bleed1:3 sure fx:slash:curse|There is a gate made of mouths, and there is a roof made of skulls. All of the air has got an edge to it
Skulls Under the Eaves|s self a3 x1.9 +60 negative fear.6:1 def_down.7:2 fx:graves:curse|They were all somebody. They have all turned round to see who is next
Threshes the Field|s r8 a2 x1.05 *2 +24 slash bleed.6:3 many>empower:1:.25 fx:slash:blood|It goes over once, quite low. Then it comes back
k_unsealed_shrine=Malevolent Shrine: No Barrier|s self a6 x.9 *4 def_down.5:1 slash bleed1:3 sure fx:slash:hellfire|He has not drawn a wall round it. He has painted it on to nothing at all, and left you a way out, so that it could be bigger
Dust, and Then a Spark|s r8 a3 x2.2 +70 fire burn:3:14 bleed>x1.35 fx:meteor:hellfire|Everything has been cut up as fine as flour. You know what they say about flour
Sits Down on the Heap|b taunt:2 fortress:1 empower:3:.45 then>!fear:1 fx:gaze:curse|It is a very tall heap. He has his chin on his fist, and he is waiting for somebody to amuse him
Lord of the Shrine|P matk%9 every2>!bleed:2,!def_down:1:.2|Somebody has to be at home, when people call
Offerings|P reap%5 foefall>hp5,mp5|They used to bring rice. Later on they brought each other
Two Hundred Paces of It|P area%16 range+1 hit.2>!bleed:2|He has never measured. It is as far as he feels like

# gb_cleave school:arcane
Shrine · Cleave|s r1 x1.7 ign.4 slash big>x1.2 fx:cut:curse|It asks how tough you are, and then it is that much sharper
Measures You Once|d r3 def_down.8:3 then>surecrit fx:sigil:curse|He has laid one finger against your chest. It is to see how thick you are
Fillets|s r1 x1.15 slash bleed.7:3 exec.1 fx:blade:blood|Along the bone. Always along the bone
Cuts to Fit|P matk%5 study%3 big%4|Every stroke tells him a little more about the next one
One Touch|P dex+2 near.35>!bleed:2,mp2|He only patted your shoulder. Look at your shoulder
Tidy in the Kitchen|P critdmg+14 kill>hp4|There is hardly any on the floor. It is a question of respect for the ingredients
Close Cut|s r1 x.95 *2 slash hit>!wither6:def:3 fx:slash:curse|One to open it. One to see what was inside
Takes the Arm First|s r1 x1.3 slash atk_down.8:3:.3 miss>next20 fx:slash:blood|It was the one with the sword in it
Passes You on the Stairs|s behind x1.35 slash crit15 crit>!bleed:3 fx:slash:steel|You have turned to look after him. The top half of you has
Knife That Knows the Joint|P ign%7 crit>!def_down:2:.15|There is a place where everything comes apart, if you know where to put it in
Never Twice in One Place|P swing%5 kill>next15|He does not care to be seen repeating himself
Clean Plate|P finisher%10 kill>mp5|He was very properly brought up. He finishes things
Cleave the Guard|s def_down.6:2 r2 x2 ign.55 slash fx:cut:curse then>!strip|That was a good shield. It is two good shields
Butterflies It|s r2 x.85 *2 slash bleed.5:3 bleed>x1.25 fx:slash:curse|Down the middle, and then you open it out flat
Skins the Armour Off|s r2 x1.5 slash def_down.9:3:.35 then>def_up:2 fx:slash:steel|All in one piece. It would make a very nice rug
Tougher Meat|P big%9 hurt>grow2:pow:5|It is not worse. It only wants a longer time, and a sharper knife
Blood to the Elbow|P drain%3 bless>!dmg15:slash|All of his elbows
Never Raises His Voice|P skill%5 still>next15|He said it quite softly. Then the hill was in two halves
Whets It on His Thumb|b atk_up:2 empower:2:.25 crit20 then>surecrit fx:focus:steel|It has gone in to the bone. He looks pleased with it
Dresses the Carcass|s r1 x1.7 slash bleed>x1.35 kill>hp8 fx:blade:blood|You are not dead yet. He does not mind. It keeps it fresh
Gives You as Far as the Bridge|d r6 fear.6:1 mark:2 def_down.5:2 then>haste:1 mp10 fx:mind:curse|He has given you as far as the bridge. He is looking forward to the bridge
Spiderweb|s self a3 x2.4 ign.5 slash many>!slow:2 fx:spikes:curse|He puts one hand flat on the street, and the street comes to pieces, all the way out to the edges
Cut to Your Own Measure|s r2 x2.4 slash ign.5 bleed.6:2 big>x1.3 fx:greatsword:curse|It was made for you. It would not have done for anybody else
Quarters It|s r2 *4 x.66 slash exec.12 fx:slash:hellfire|Then he has the quarters halved

# gb_dismantle school:arcane
Dismantle|s x1.2 r7 slash bleed.65:2 clean>x1.2 fx:slash:curse|You never see it. You see the building behind you come down
Flicks One Over His Shoulder|s r8 x1.1 slash crit15 then>soon15 fx:slash:steel|He was going the other way
Slices the Rain|s cone5 x1.1 slash many>mp6 fx:slash:cold|You can see where it goes, that way. It is the only courtesy that you will get
Reach of a Look|P range+1 far%2 full>next10|If he can see it, then it is already in pieces
Rooftops Come Off|P area%8 foefall>empower:1:.2|There is a view, now
Unseen Edge|P acc+5 hit.25>!bleed:2|It does not whistle. It does not shine. There is a line on the wall, and then there is not a wall
Crosscut|s r6 x.8 *2 slash crit>!root:1 fx:slash:steel|One this way. One that way. It is called a lattice, he says, and it is for pastry
Cuts the Ground Away|s r7 a1 x1.1 slash root.5:1 slow.5:2 fx:quake:curse|He did not aim at you. He aimed at what you were standing on
Hail of Edges|s r7 *4 x.36 slash bleed.35:2 clean>x1.2 fx:blackrain:curse|They are none of them very big. There are a good many of them
Finds You Dull|P few%4 crowd>!def_down:1:.15|He has not used the second pair of hands. It would be a compliment
Sharper at a Distance|P far%3 crit+3 far>next15|You did well to stay back. It has made no difference at all
Scars the Skyline|P big%8 kill>!nova20:slash|They will be able to see from the next town that he was in a mood
Divine Arrow|s r8 a2 x1.6 fire burn1:3 burn>x1.2 fx:lance:hellfire|He draws it out of nothing, and it comes out burning. He has only got to let go
Kamutoke|s r7 l7 x1.6 lightning stun.3:1 wet>x1.3 fx:bolts:lightning|It is a short staff with two heads to it, and he was given it a very long time ago, by somebody who was frightened
Cuts a Lattice|s r7 a1 x1.55 slash root>x1.25 ign.25 fx:strings:curse|It comes at you standing up, like a gate
Stove Is Lit|P dtype:fire:10 curse.4>!burn:2|First you cut it up. Then you put it on the heat. He does not see what is so hard about it
Leaves the Bones|P finisher%9 foefall>!dmg20:slash|He is a tidy eater. There is a pile
Hands in His Sleeves|P proud%8 every3>next20|He has not taken them out yet. You have lost four people
Opens the Oven Door|b flameblade:3 empower:2:.25 then>ward_fire:3 fx:ignite:hellfire|There is a small word that goes with it. It lights up his teeth
Whole Line at Once|s l8 x1.5 slash hit>!def_down:2:.2 fx:slash:curse|You had formed up in ranks. It was very thoughtful of you
Pays You Out in Slices|s r6 *3 x.55 slash ill>x1.25 fx:slash:hellfire|Thin ones. It lasts longer that way
Furnace Unbound|s fear.4:1 r9 a4 x2.8 fire burn1:4 bleed>x1.2 fx:sun:hellfire|He has put his hands together, and the whole of the night has gone the colour of a stove
Fells the Tower|s r8 a2 x2.2 blunt stun.35:1 many>!slow:1 fx:fallen:curse|He cut it off at the ground floor. It took its time about falling. He picked which way
Nothing Longer Than a Finger|s r7 *5 x.55 slash bleed.4:3 half>x1.2 fx:slash:hellfire|He held up his own, so that you would have some idea of the size

# gb_ten_shadows school:arcane
Divine Dogs|u sum:jj_dog:2:5 r4 then>!mark:1,mp3 fx:wild:shadow|One of them is white, and one of them is black. They have come up out of the floor, and they have already got the scent
Rabbit Escape|b decoy:2 eva_up:2:20 then>slip2 fx:swarm:shadow|There are four hundred of them. One of them has got four eyes
Toad's Tongue|s r6 x1.05 pull3 root.4:1 fx:chains:shadow hit>!wet:2|It is very long, and it is quite sticky. It has got you round the middle
Sees What the Boy Did Not|P matk%4 summon%8|There was so much in there. It had only been used to fetch things
Packs It All in His Shadow|P hp%4 call>shield:1|There is a spear down there, and a change of clothes, and something that breathes
Night Falls Off His Feet|P night%9 eva+2 dodge>!dmg15:negative|It does not point the way that everybody else's points
Nue Lightning|s r6 lightning stun.5:1 x1.2 wet>x1.4 fx:bird:lightning|An owl with the face of a mask, and a storm under each wing
Great Serpent|s r5 x1.35 pierce root.5:2 alone>x1.2 fx:dragon:shadow|It comes up from underneath, with its mouth open already
Max Elephant|s r6 a2 x1.1 cold wet:3 push2 fx:wave:cold|It is pink, and it is the size of a chapel, and it has been holding its breath
Good Dog|P company%4 call>mp5|He does not hit them. They would prefer it if he did
Totality|P callfall>empower:2:.3,grow4:pow:4|One of them dies, and leaves the rest of them everything that it had
Keeps the Mask On|P cha+2 step>!fear.3:1|Something is looking at you from under his sleeve. It has a great many teeth, and no eyes to speak of
Merged Beast Agito|u sum:jj_agito:1:5 r4 then>&regen:2 fx:gate:shadow|Four of them went into it. It has the wings, and the tail, and the antlers. It heals you while it kills somebody
Round Deer|h r5 a1 x1.4 cleanall matk then>&ward_poison:2 fx:heal:nature|A very large stag, made of the dark, and everything it breathes on is mended
Piercing Ox|s l8 x1.6 pierce push2 late>x1.25 fx:wave:shadow|It can only run straight. The further off it starts, the less there is of you afterwards
Half in the Floor|P eva+3 cursed.4>eva_up:2:15|He is only there from the waist upward. You keep hitting the paving
Shade for the Hounds|P healed%8 call>&atk_up:2:.2|They run better when it is all one shadow, from here to the wall
Not Tamed, Persuaded|P summon%12 start>taunt:1|He beat every one of them by himself. They thought that it would be ten against one, and in a way it was
Into His Own Shadow|b blink7 hidden:1 then>cool1,mp3 fx:pit:shadow|It is only as deep as he wants it to be. There is a door at the other end
Tiger Funeral|s r5 x1.5 slash bleed.6:2 mark>x1.25 kill>&hp6 fx:reaper:shadow|It walks behind the coffin. It is not there for the coffin
Bottomless Well|u sum:jj_toad:2:4 r4 then>&eva_up:2:12 fx:pit:shadow|Two of them, small, with wings, off the bottom of the shadow. They are neither of them quite a bird
Chimera Thunder|s r7 a3 x2.6 lightning stun.6:1 then>steady fx:bolts:lightning|All of the wings at once, and all of the storm
Shadow Garden|s self a4 x1.8 negative root.7:1 blind.5:2 then>hidden:1 fx:pit:shadow|It comes up to the ankles, and then to the knee. Everything that he has got is in there with you
All Ten, and None of Them Tame|s r8 a2 x.8 *3 negative bleed.5:3 night>x1.25 fx:wild:shadow|He has opened the door, and stood to one side of it

# ga_mahoraga school:arcane pet:Mahoraga
Rite of Subjugation|b taunt:2 empower:3:.4 hp.08 then>&atk_up:2:.2 fx:sigil:shadow|It calls the General for everybody who is here, and it does not say whose side it will be on
Blade of the General|b flameblade:2 crit15 acc_up:3 then>next25 fx:greatsword:holy|He has borrowed only the arm
Stands Where He Points|b blink6 haste:2 then>&acc_up:2,next20 fx:gate:shadow|He points at a place, and he is in it. The other one had got there first
Wheel Has Turned Once|P adapt%10 turn>hp1|Click. That will not work on him so well again
Waits for the Click|P taken%3 hurt.3>next15|He has let you hit him. He has let you hit him twice. He is listening for something
Takes Notes From It|P int+2 spelled>grow3:mdef:4|It has worked out how to cut the thing that cannot be cut. He would like to see that again, slowly
Wheel of Adaptation|b shield:3 mdef_up:4 def_up:4 then>purge fx:clock:gold|It goes round by one, and every hurt that you have done him is out of date
Ate That Yesterday|b ward_fire:2 ward_cold:2 ward_lightning:2 regen:2 fx:wings:gold then>mp5|It has had that before. It did not care for it, and it will not be having it again
Turns It on You|s r4 x1.55 then>!strip then>cool1 fx:clock:curse|What you did last time, the other way about
Eight-Handled Sword|s r2 x2.5 ign.5 slash vs:undead:1.4 fx:greatsword:holy|One touch of it and a curse is gone altogether. You are not a curse. It will only cut you in half
Rolls Up Its Sleeve|s behind x1.6 blunt stun.35:1 hit>empower:1:.2 fx:hammer:holy|It is behind you. It is very quick, for something that has to stoop to get in at a door
Throws You Through the Station|s r1 x1.75 blunt push5 hit>!late20,!slow:1 fx:quake:shadow|There were five walls. You remember the first two
Wheel Keeps Turning|P adapt%4 every4>purge|It has eight handles. He has seen it go all the way round
Four Wings, No Eyes|P mdef+4 immune:blind foecast>!slow:1|It does not look at you. It turns its head to where you are, and that is worse
Loyal to Nobody|P summon%14 callfall>soon50,mp10|It would kill him if it could. He finds that restful
// Mahoraga's own, three to choose from at levels 1, 3, 5, 7 and 9, beside the three above (data/general.js)
Quick on the Uptake|pet P genquick%15|You will not have to show him a third time
Taller Than the Gatehouse|pet P hp%20 genfirm+1|A cart ran into him this morning. They are still picking up the cart
Closes Up While You Look|pet P genmend%10|There was a hole in him. You were quite proud of it
Cuts You to Measure|pet P genwhet%8|The first one was only to see how you are put together
Whoever Was Beside You|pet P gensweep%50|He does not aim round people. It has never come up
Made for Unmaking Devils|pet P genbanish%40|Anything that ought to be dead goes quiet when that sword comes out
Better for the Beating|pet P genheal%6|You have been at it for an hour, and he looks well on it
Every Lesson Is Paid Back|pet P genfury%5|Whatever you teach him, he teaches you
Never Catches the Same Cold|pet P genonce+1|He was poisoned, a long time ago. It did not take a second time
Shares the Answer|pet P genshare%50|He has worked it out. He turns his head, and now they both know
Finds a Gap|pet P genpierce%30 gengap+2|There is always one. He goes along the edge of you with his thumb until he comes to it
Distance Is No Help|pet P genchase+1|You were over there, and so you felt safe. Now he is over there
Dies Badly|pet P genlast%35|He has tried it once, to see what it was like, and he does not mean to do it again
Skips Three Handles|pet P genagain+4|Click, click, click. That was not your turn
Seen Most of This Before|pet P genahead+2|He is older than your grandfather's sword, and he has met your grandfather

# gw_world_cutting_slash school:arcane
World Cutting Slash|s r9 l9 x3.2 ign1 slash sure fx:erase:curse|He does not aim it at you. He aims it at the place that you are in
All Four Hands to It|b empower:3:.5 atk_up:3 then>next35,steady fx:power:curse|Two make the sign, and one holds it steady, and one of them is waving to you
Shows You Where It Will Go|d r8 def_down:3:.4 mark:3 root.7:1 then>surecrit mp18 fx:slash:curse|He draws it across the air for you with one nail, quite slowly
Sever Space|s r10 l10 x3.4 ign1 slash sure uses1 then>late40 fx:erase:hellfire|The sky has got a seam in it. It does not close until the morning
Cuts the Bridge, and the River|s l9 x2.4 slash stun.3:1 then>!slow:2 fx:cut:cold|The water has stopped to think about it
Divides You From Your Luck|s r7 x2.5 slash dispel exec.15 full>x1.2 fx:cut:gold|Everything that was going to go right for you is on the other side of the line
Edge of the World|P matk%8 crit+6 ign%8|It is a good deal nearer than you had supposed
Honoured, He Says|P duel%14 kill>grow8:pow:3|You were worth the trouble. He will remember your name for as long as a week
Nothing Left to Cut|P finisher%14 kill/1>again|He has looked about for something else. He has found it
`;
