// The Red Mage's advancements and awakenings.
export default `
# ja_magic_sword school:arcane need:sword res:sp
m
Edge Alight|m x1.4 fire burn.6:3 burn>!def_down:2 kill>spread|He drew it out of the scabbard, and it was already burning
Frostbound Guard|b guard:3:.5 def_up:3:.25 shield:2|You hit it. Now you cannot let go
Thunder Down the Fuller|m x1.4 lightning stun.25:1 wet>x1.4|It runs along the groove. That is what the groove is for
Steel Carries It|P atk%9 matk%9 blow3>mp6|Neither one of them is showing off
Spell in the Scabbard|P opener%22 cast2>next20|He put it in last night, so that it would be ready
Etched Plate|P def+3 mdef+5 thorns%12|He did it himself, with a nail, in winter
Flame Cleaver|m x1.3 a1 fire burn.5:3 many>&atk_up:1|The air catches first
Three Elements, Three Cuts|m x.7 *3 cold slow.4:2|He says their names as he goes
Break the Ward|m x1.6 arcane dispel mdef_down.7:3|It rang like a glass and then it was not there
Volcano Oath|m x2.6 fire ign.3 burn.7:3|Point down, both hands, and up it all comes
Sword Big as a Tower|m x1.9 l6 arcane need:sword|Only the first yard of it is steel
Unsheathe the Storm|m x1.5 a2 self lightning stun.25:1 many>soon20|It has been in there all this time, turning over
Whetstone, Hot|P dtype:fire:12 blow3>!burn:3:7|He spat on it, and it screamed
Counts in Sparks|P crit>mp6,empower:1|Eleven so far, and it is not yet noon
Left Hand, Right Hand|P atk%4 matk%4 cast2>dmg30:arcane|Neither tells the other
f
Cast on the Backswing|m x1.1 arcane @haste:1|She does not see why it should be wasted
Thrown Spell, Caught Blade|s x1.4 r6 @atk_up:2 mp|One goes and the other comes
Blink and Cut|m x1.3 arcane behind|There was a sort of pop
Mind Before Steel|P matk%12 acc+6|It gets there first. It opens the door
The Free Hand|P mpregen%3 matk%6 acc+5|It is never quite empty
Never Two the Same|P fresh%14 cast4>nova40:arcane|You learned the last one so nicely
Ribbon of Frost|m x1.5 r3 cold slow.7:2|It was a sword, and then it was rather longer than a sword
Spark Step|m x1.4 c6 lightning blind.4:1|Four footprints, and they are all smoking
Phoenix Feint|m x1.6 fire hit>slip2|That was the feint. You are on fire
Blade Made of Morning|m x2.3 arcane sure crit15|There is a hilt. The rest she makes up as she goes along
Dancing Swords|s x.55 *5 a1 slash mp|She has let go of all of them, and they have not noticed
Sever the Spell|m x2.2 arcane dispel mpsteal.5 silence.5:2|She cut the word in half while it was still in your mouth
Glove Off for the Spell|P spelled>next30 mdef+4 spelled>mp5|On again for the sword
Ribbon Round the Hilt|P hit.3>dmg35:cold|It is always a little stiff with frost
Says It Under Her Breath|P cast3>haste:1|You will have seen her lips move
# jw_runeblade school:arcane need:sword res:sp
m
Runes Down to the Tang|P atk%16 matk%16 hit>mp4 blow4>free|He ran out of sword and carried on down his arm
Anvil Mind|P hp%12 taken%6 tenacity%30|You could shoe a horse on it
Every Word a Weapon|P skill%14 echo%22|He keeps the vowels sharp
Name of the Sword|m x3.8 arcane ign.4|He says it. You hear all of it, except the end
Seven Runes Burning|m x.6 *7 fire burn.5:3|Each one lights up just before it hits you
Break the World's Seal|m x2.4 a2 self arcane dispel def_down.6:3:.35|It was holding something shut
Reads It Aloud|b atk_up:4:.35 empower:4:.35 then>ward_arcane:4|All nine letters stood up
Etched in the Air|m x1.6 l7 arcane hit>!mdef_down:3 many>next40|It was there for a week afterwards
Hammer of the First Letter|m x2.7 a1 fire kill>empower:3|The first letter was a wall
f
Written on the Wind|P matk%18 kill>empower:2|She does it with one finger, in passing
Sword in Her Thoughts|P first+1 fresh%22 cast3>cool1|You cannot disarm that
The Eighth Rune|P exploit%25 cast3>leap60:arcane|Everybody learns seven
Storm of Letters|s x2 a3 arcane blind.5:2 silence.4:2 mp|The whole library, one letter at a time, at eighty miles an hour
She Thinks, It Cuts|m x3.4 r6 arcane sure crit20 gilt>x1.3|She had not even stood up
Poem in Nine Strokes|m x.45 *9 arcane crit10|It rhymes. You are the last line
Letters Like Swallows|s x.7 *4 r7 arcane kill>&next30|They went south, through him
The Quiet Rune|m x2.5 silence.7:2 mage>x1.4|You can see where it is. You cannot hear it
Signs It With a Flourish|m x1.2 *2 crit>copy,free|The tail of the last letter is nine feet long
# ja_sage school:arcane
m
White Page|h x1.5 r5 cleanse then>~mp6|He runs his thumb down the margin
Black Page|s x1.4 negative mdef_down.5:2|It is the one stuck to the back of it
Footnote|s x1 dispel silence.4:2|It is in very small print, and it says that you do not get to do that
Both Halves of the Book|P matk%9 heal%9|It falls open in the middle now
Dog-eared Corners|P thrift%14 mpregen%2 every4>cool1,free|He knows where everything is
Reads by Any Light|P mdef+6 tenacity%22|Even that kind
Chapter on Fire|s x1.6 a1 fire burn.4:3 burn>&empower:2|The ink is still wet
Chapter on Mercy|h x1.2 a2 r5|It is shorter than it ought to be
Opposing Arguments|s x.85 *2 @regen:2|On the one hand. On the other
Whole Work, Annotated|s x2.6 dispel|He has some remarks
The Last Chapter|s x2 a1 negative slow.6:2 fester.6:3|He never reads this one out loud. He is reading it out loud
Open to Any Page|p a3 empower:4 regen:3 mdef_up:4|And there it was
Spectacles on a String|P foecast>free heal%6|He looks at you over them
Remembers Your Grandfather|P study%4 start>!def_down:2|You have his temper, and his left knee
Pot Never Boils Dry|P every3>&mp5|He puts the lid on with his foot
f
In, White|h x1.3 a1 r5 then>&mdef_up:2|Slowly, through the nose
Out, Black|s x1.2 a1 negative|And let it go
Hold It|b empower:3:.35 shield:3|Count to four
One Breath|P heal%12 mpregen%3|She has not taken another one since the spring
Still Lake|P mdef+5 regen%2 mp%8|Drop something in it. Go on
Two Sides of a Leaf|P echo%16 cover%8|She turns it over and there you are
Harm Into Help|s x1.5 negative steal.6 me>x1.4|It went in as a wound, and it came out as a cup of tea
Balance Struck|s x1.3 atk_down.6:3 def_down.6:3 ill>&hp6|She put her finger on the scale
Moss Over Stone|h x1.1 r5 @def_up:3 regen1:3|Leave it alone for a bit
Long Exhale|s x1.7 a2 holy blind.4:2|All the candles go out, and then all the candles light
Heaven in One Lung|h x1.6 a3 r6 cleanse then>&cool1|She has been holding it for all of you
Nothing Extra|s x2.6 arcane sure ign.3|She took out everything that was not the spell
Half Good, Half Not|P mend>next20 kill>&hp5|She thinks it comes out even
Weighs Two Feathers|P mend>empower:1 mpregen%2|One of them was heavier. She did not say which
Black Thread, White Needle|P curse>&hp4|It is holding you together, isn't it
# jw_archsage school:arcane
m
Wrote the Book|P matk%16 heal%16 cast5>&empower:2|There are mistakes in it. He put them there for you
Answers Before the Question|P first+1 fresh%20 acc+10|Forty-one. No
Library of One|P thrift%25 mp%15 tenacity%30|He gave the real one away
The Unabridged Fire|s x2.4 a3 fire burn.6:4 dispel|You have only ever seen the summary
Everything Mends in Print|h x2.1 a3 r7 cleanall|He corrects it. All of it. There, and there
Last Word on the Subject|s x4 arcane ign.4 silence.6:2|He puts the pen down
Chapter Forty|s x2.8 r7 arcane hit>!mdef_down:3,&mdef_up:2|It is the one with the drawings
Everyone Sit Down|p a4 regen:4:.08 shield:2 then>&cool1|They had not noticed they were tired
Red Pencil|d r7 atk_down1:3:.35 then>strip,late25|He corrected your sword arm
f
The Breath That Began It|P heal%18 matk%14 regen%2|She remembers whose it was
No Black, No White|P echo%30 mpregen%4 bless>free|It is only colour, when you have looked long enough
Gentle and Terrible|P exploit%18 cover%14 inspire%8|She is being gentle
All Winds Home|s x2.1 a3 holy push2 blind.5:2|Everything that ever blew is let back in at the one window
Death, Turned Over|h r5 revive.8 then>~empower:3|There was something written on the other side
Breathing for the World|p a5 regen:5:.08 empower:4:.35 mdef_up:4 then>&cleanse|In. And everybody. Out
Both Hands at Once|s x2 r6 steal.4 then>&hp12|One gave. One took. She did not look
Moon in the Teacup|h x2 a2 r6 cleanall night>&empower:3|She turned it a little, and drank
Tide Table|b haste:2 empower:4:.35 then>&regen:3,&haste:1|In at six. Out over your walls by noon
# ja_arcane_archer school:arcane need:bow res:sp
m
Arrow and After|r x1.3 a1 arcane|The arrow is the part you can dodge
Pin the Rune|r x1.2 arcane def_down.6:3 mdef_down.6:3|It is stuck in you, and it is ticking
Hawk With a Lit Tail|r x1.3 fire burn.7:3 burn>leap50:fire|It knows its own way
Fletched With Words|P matk%8 atk%8 far>next25|He splits them down the middle and he binds them on with thread
Heavy Draw, Heavy Thought|P when:bow ign%14 rooted%10|Both of them ache in the mornings
Quiver Without a Bottom|P thrift%16 range+1|He did find the bottom once. There was somebody down there
Shell of Frost|r x1.4 cold slow.7:2 a1|It goes in as an arrow
Through and Out and Back|r x.95 *2 arcane|He whistles for it
Arcane Siege Bolt|r x1.9 arcane ign.4 push2|The bow is only there to point it
Sun on a String|r x1.9 a2 fire blind.5:2|He draws, and everybody gets a shadow
Nine Runes, One Shaft|r x2.8 arcane ign.3 crit15|There was no more room on it
Rain He Wrote|r x.45 *5 a1 arcane many>!mdef_down:2|He wrote it last night, and it is addressed to you
Beeswax and Ink|P matk%5 cast3>surecrit|There are words on every shaft, very small
Fourth Feather|P range+1 blow4>!mdef_down:3|It steers. He talks to it
Patient as a Spell|P opener%10 still>free|He had been drawing it since breakfast
f
Nothing on the String|r x1.4 arcane sure hid>x1.4|She let go of it anyway
Seeker|r x1.2 arcane bounce2|It is asking for you by name
Moonlight, Drawn|r x1.2 cold blind.5:2 mp|She got it off the water
Aims With Her Eyes Shut|P crit+8 acc+10 still>empower:1,acc_up:1|It is less distracting
Bow of Breath|P matk%12 mpregen%2|You can see it on cold days
Faint Blue Line|P far%4 miss>next35|It is between her and you. It has always been there
Arrow That Was Never|r x1.7 arcane ign.5|You are looking for the hole
Whisper Volley|r x.55 *4 arcane silence.35:2|You hear your own name, four times, getting closer
Slow Comet|r x1.5 a1 arcane delay.4 slow.6:2|You could walk out of the way of it. You do not seem to be
Draw Down a Star|r x2.4 a1 arcane stun.3:1|One of the small ones. Nobody will miss it
Heart's True North|r x2.7 arcane sure crit20|It has only ever pointed at one thing
Curtain of Bright Rain|r x1.4 a3 arcane mark.5:2|It is lovely. Get under something
Arrow Knows the Way|P far%2 miss>dmg60:arcane|She only tells it who
Glass Quiver|P crit>mp5 blow5>empower:2|You can see them swimming about in it
Whistles It Back|P kill>free,sp8|It came, and it had brought something
# jw_astral_shot school:arcane need:bow res:sp
m
Bow Made of Horizon|P when:bow atk%14 matk%14|He strung it one evening, when it was flat calm
Knows What It Weighs|P ign%22 big%20 blow4>!def_down:3|Light. It is heavier than you think
Constellation at His Back|P crit+10 echo%20 fresh%12|The Archer. It turned round when it saw him
Comet Season|r x2.2 a3 arcane burn.6:3 push1|It comes every seventy-six years, and also now
Arrow to the End of the World|r x4 l12 arcane ign.5 night>x1.3|He got a letter from there, asking him to stop
Anvil of Falling Stars|r x.7 *6 a1 arcane stun.2:1|You are the anvil
Pulls Down a Star|r x2 a2 r8 arcane many>empower:2 night>x1.3|It left a hole. He says it will heal
Bow of Bent Moonlight|b atk_up:4:.4 empower:3 night>haste:2|You could see through it, to his teeth
Splits Before It Lands|r x1.1 *3 arcane live>leap70:arcane|He whittled it that way
f
Dreams of the Far Side|P matk%18 mpregen%4 kill>empower:3|She left the window open
The String Is Starlight|P first+1 night%16|It hums, and the dogs all look up
Where It Always Was|P acc+18 finisher%25 echo%15|She shoots, and then it turns out that you were standing there
Milky Way|r x2 a4 arcane slow.6:2 blind.5:2|She drew it from one side of the sky to the other, and let go in the middle
She Shot the Sun's Reflection|r x3.8 arcane sure crit30 lone>x1.25|So the real one went out as well, for a second
Every Wish You Made|r x.5 *9 arcane bounce1|They were falling anyway
Comet's Tail|r x1.8 l9 arcane burn.6:3 many>ready|She let go, and it went on for a while
Two Heavens in One Quiver|r x2.5 arcane mage>sip20|One of them is not ours
Holds Her Breath, and So Does the Sky|b hidden:1 crit30 then>next60|There were stars, and they stopped
`;
