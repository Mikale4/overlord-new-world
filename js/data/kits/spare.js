// What a base class teaches instead when one of a level's three is no use to whoever is choosing (rpg/character.js
// slotThree): they know it already (an orc is born to the war cry a Warrior learns at 7), or it is done with something
// they have no hands to hold. So there are always three to choose from (the owner's rule). A slot's spares are offered
// in order; nothing here is held or worn, so they do for every body there is.
export default `
# jb_knight s1
Square Up|m x1.2 need:none big>x1.25 @def_up:1|Chin level, feet apart. You first
# jb_knight s3
Give Them the Shoulder|m x1 need:none push2 then>steady|It is a very heavy shoulder
Set Like Stone|b def_up:2:.35 mindward:2 then>next20|Nothing is coming through here today
# jb_ranger s1
Flick a Stone|r x1.2 r6 need:none acc10 clean>x1.15|Round, grey, and about the size of an eye
Two for the Noise|r x.7 *2 r6 need:none then>!mark:1|One to make them look. One for when they look
# jb_ranger s2
Nose to the Wind|P acc+5 crit+4 start>!mark:2|Wet dog, old leather, and one of them is afraid
Knows Every Root|P eva+4 run%3 acc+3|And the one stone that turns over
# jb_ranger s3
Read the Tracks|b acc_up:3 reveal then>next25|Three of them. One limps
A Bit of String|d r6 a1 slow.7:2 atk_down.4:2|It is only string. It is where the string is
# jb_ranger s5
Waits for the Second Step|P still>next20 opener%10|The first one is only them being careful
# jb_warrior s1
Headlong|m x1.1 c3 need:none run>x1.2|It is not a plan. It works
# jb_warrior s3
Shoulder Through|m x1.2 c4 need:none push2 atk_down.5:2|The door was open. There had not been time to look
# jb_warrior s4
Thump the Ground|p a3 def_up:3:.2 then>&mindward:2|Once, twice, and then all of them are doing it
# jb_warrior s7
Digs In|b def_up:3:.35 guard:1 then>steady|You could build a house on it
# jb_martial s4
Breath Held at the Bottom|b regen:3:.06 cleanse|Count to nine. Now the other nine
# jb_swordsman s7
Drawn Twice, One Line|P crit+5 crit>next25|The second goes exactly where the first one went, and nobody ever sees it
# jb_thief s5
Skips the Fourth Stair|P opener%10 move+1 crit+2|It creaks. It has always creaked
# jb_thief s7
Already on the Roof|b blink4 eva_up:2 then>next20|You heard the tiles
# jb_arcane s3
Folded Paper Ward|b shield:2 ward_arcane:3 mp|A small square of paper, and a great deal of confidence
# jb_arcane s4
Wool That Is Not Wool|d r6 a1 root.5:1 slow.4:2|It is made of light, and it is all round your ankles
# jb_arcane s5
Burst of Glass|s x.85 +14 r7 a1 pierce many>!bleed:2|It was a window, in another house
# jb_arcane s7
Long Bright Line|s x.95 +14 l8 arcane mdef_down.4:2|You could rule a page by it
# jb_arcane s8
Quarter Past, Again|b empower:3:.25 then>cool1 mp|It was a quarter past. It is a quarter past
# jb_red s5
Both Candles|P matk%5 atk%5 cast3>mp4|One for the left page, and one for the right
# jb_red s7
Gap in the Sentence|b haste:1 blink3 mp|There is one in every spell, if you listen. It is about as wide as you are
# jb_druid s3
Coat of Moss|a r4 regen:3:.05 ward_blunt:3|It is warm, and until this morning it was somebody's hill
# ja_beast_tamer s1
Nips at the Heels|m x1.1 c4 need:none slow.7:2 push1|The way you would move a sheep
# ja_beast_tamer s2
First to the Water|P pack%6 def+2|The others wait. Nobody ever told them to
# ja_beast_tamer s3
Up on Its Hind Legs|d a2 r3 fear.5:1 atk_down.6:3|It had been lying down until now
# ja_weapon_master s2
Knows Where to Put It|P crit+4 exploit%14|There is a place, just under the ribs
# jw_thousand_arms s1
Never the Same Blow Twice|P atk%12 swing%6|You had just got ready for the last one
# ja_blade_dancer s2
Nobody Leads|P run%4 counter%12|There is no music, either
# jw_tempest s1
Middle of the Weather|P move+1 eva+8 crowd%5|It is quite calm, just there
# jw_thunderspear s1
Knew It Would Rain|P dtype:lightning:16 run%4|An hour before anybody else did
# ja_ninja s1
Leaves in Your Face|m x1 need:none blind.6:2 then>hidden:1|It is autumn wherever they go. That ought to have been a clue
# ja_ninja s2
Was the Woodpile|P still>hidden:1 eva+3|You leaned on it
# ja_ninja s3
Only One Set of Prints|P crit+8 fresh%8|They come up behind yours, and then there is no they
# ja_ninja s4
Drops From the Rafters|P opener%14 start>surecrit|There was dust, a moment before
# jw_shinobi s1
Nobody Was Ever Here|P opener%18 kill>hidden:1,haste:1|The bed is made. The candle is still warm
# ja_javelineer s2
Long Run-Up|P run%4 crit+3|Start further back. No, further
# any cleave
Clear Some Room|m x.9 a1 self need:none push1 then>guard:1|That is better. You can breathe in here now
# any taunt
Turn Around, Slowly|d a2 r3 taunt.8:2 then>guard:1|They really did not like that
# any war_cry
Beats on Their Chest|p a3 atk_up:2 then>&steady|You can feel it through the ground before you hear it
# any evasion
Loose in Every Joint|P eva+6 tenacity%10|There was somebody there when you swung
# any whirlwind
Both Arms Out|m x1.1 a1 self need:none slow.4:2|And round, and round. It used to be a game
# any charge
Lowers the Head|m x1.2 c4 need:none atk_down.5:2|The rest of the body is only there to push
# any magic_shield
Paint on the Skin|b mdef_up:3 ward_arcane:3 mp|Three lines, and a dot in the middle. The dot is the important part
# all skill
Stare Them Down|d r5 atk_down.7:3 then>!late25|Nobody has blinked yet
Shake It Off|b cleanse regen:2 then>sp8,mp8|All of it: the mud, the blood, the last five minutes
Get Behind Me|a r4 def_up:2:.3 then>~shield:1|You did not have to be asked
# all passive
Old Scar|P fort+4 critted>shield:1|It aches before rain, and before trouble
Eats When There Is Food|P hp%4 fort+2 foefall>hp3|You never know about tomorrow
`;
