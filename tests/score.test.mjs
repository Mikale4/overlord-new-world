// The recorded score (js/audio/score.js, music/): every track is a real file with a sane entry in music/index.json, and
// pickCue gives each place, kind of fight and named character the music meant for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { TRACKS, FALLBACK, THEMES, pickCue, areaCue, cueTracks, themeOf, trackFile } from '../js/audio/score.js';
import { MONSTERS } from '../js/data/monsters.js';

const index = JSON.parse(readFileSync('music/index.json', 'utf8'));
const have = new Set(index.tracks.map((t) => t.id));

test('every listed track is a real mp3 with its length, loop window and gain measured', () => {
  assert.equal(new Set(TRACKS.map((t) => t.id)).size, TRACKS.length, 'track ids are unique');
  for (const t of index.tracks) {
    const def = TRACKS.find((x) => x.id === t.id);
    assert.ok(def, `${t.id} is in TRACKS`);
    assert.ok(existsSync(trackFile(def)) && statSync(trackFile(def)).size > 50000, `${t.id} has its file`);
    assert.ok(t.duration > 8 && t.loopEnd <= t.duration + 0.01 && t.loopStart < t.loopEnd - 4, `${t.id} loop window`);
    assert.ok(t.gain > 0.05 && t.gain <= 1.5, `${t.id} gain`);
  }
  // the first wave is all there: area music, every kind of fight, the characters' themes, the stingers
  for (const t of TRACKS.filter((x) => x.wave === 1)) assert.ok(have.has(t.id), `${t.id} was made`);
  assert.ok(index.tracks.length >= 31);
});

test('every cue reaches a track (its own or a neighbour\'s), and fallbacks never loop', () => {
  const cues = new Set([...TRACKS.map((t) => t.cue), ...Object.keys(FALLBACK)]);
  for (const c of cues) {
    if (c.startsWith('sting_')) continue;
    assert.ok(cueTracks(c, have).length > 0, `${c} plays something`);
  }
  for (const c of Object.keys(FALLBACK)) {
    const seen = new Set();
    for (let x = c; x; x = FALLBACK[x]) { assert.ok(!seen.has(x), `${c} fallback loops at ${x}`); seen.add(x); }
  }
  // the field battles take turns: three pieces, not one
  assert.ok(cueTracks('battle', have).length >= 3);
});

test('the kind of fight picks its music', () => {
  const B = (o) => pickCue({ scene: 'world', battle: true, hour: 12, ...o });
  assert.equal(B({ battleKind: 'field' }), 'battle');
  assert.equal(B({ battleKind: 'field', boss: true }), 'battle_boss');
  assert.equal(B({ battleKind: 'story' }), 'battle_story');
  assert.equal(B({ battleKind: 'undead' }), 'battle_undead');
  assert.equal(B({ battleKind: 'arena' }), 'battle_arena');
  assert.equal(B({ battleKind: 'war' }), 'battle_war');
  assert.equal(B({ battleKind: 'tomb' }), 'battle_tomb');
  assert.equal(B({ battleKind: 'tomb', boss: true }), 'battle_boss');
  // a named foe brings their own theme, whatever the kind of fight
  assert.equal(B({ battleKind: 'story', foeIds: ['Clementine', 'clementine'] }), 'theme_clementine');
  assert.equal(B({ battleKind: 'story', foeIds: ['Brain Unglaus', 'brain'] }), 'theme_brain');
  assert.equal(B({ battleKind: 'story', foeIds: ['jaldabaoth'] }), 'theme_jaldabaoth');
  assert.equal(B({ battleKind: 'tomb', foeIds: ['shalltear'] }), 'theme_guardians');
  assert.equal(B({ battleKind: 'story', foeIds: ['gazef'] }), 'theme_gazef');
  assert.equal(B({ battleKind: 'field', foeIds: ['hamsuke'] }), 'theme_hamsuke');
  // every themed monster id is a real monster
  for (const ids of Object.values(THEMES)) for (const id of ids) if (/^[a-z_]+$/.test(id) && MONSTERS[id] === undefined) {
    assert.ok(['demiurge', 'aura', 'mare', 'sebas', 'yuri', 'solution', 'cz', 'pandora', 'renner', 'lakyus', 'evileye', 'gagaran', 'tia', 'tina'].includes(id), `${id} is a monster or a known person`);
  }
});

test('talking with someone with a theme plays it; the title and the Throne Room have theirs', () => {
  assert.equal(pickCue({ scene: 'title' }), 'title');
  assert.equal(pickCue({ scene: 'world', hour: 12, characters: ['renner', 'Princess Renner'] }), 'theme_renner');
  assert.equal(pickCue({ scene: 'world', hour: 12, characters: ['gazef'] }), 'theme_gazef');
  assert.equal(pickCue({ scene: 'world', hour: 12, mood: 'throne' }), 'theme_ainz');
  assert.equal(pickCue({ scene: 'world', hour: 12, mood: 'battle' }), 'battle_story');
  assert.equal(themeOf('Nobody'), null);
});

test('places pick their music, by day and by night', () => {
  const W = (name, o = {}) => pickCue({ scene: 'world', hour: 12, areaCue: areaCue({ name, ...o }), ...o });
  assert.equal(W('E-Rantel', { place: 'erantel' }), 'erantel');
  assert.equal(pickCue({ scene: 'world', hour: 23, areaCue: 'erantel' }), 'town_night');
  assert.equal(W('Carne Village', { place: 'carne' }), 'village');
  assert.equal(W('Great Forest of Tob'), 'forest');
  assert.equal(W('Katze Plains'), 'katze');
  assert.equal(W('Sunken Crypt'), 'dungeon');
  assert.equal(W('Green Claw Village'), 'lake');
  assert.equal(W('Re-Estize Borderlands'), 'fields_day');
  assert.equal(pickCue({ scene: 'world', hour: 2, areaCue: areaCue({ name: 'Re-Estize Borderlands' }) }), 'fields_night');
  assert.equal(W('Nazarick: the Throne Room (Tenth Floor)', { region: 'nazarick' }), 'theme_ainz');
  assert.equal(W('Nazarick: the Royal Suite (Ninth Floor)', { region: 'nazarick' }), 'tomb_suite');
  assert.equal(W('Nazarick: the Glacier (Fifth Floor)', { region: 'nazarick' }), 'tomb_glacier');
  assert.equal(W('Nazarick: the Hall of Statues (Tenth Floor)', { region: 'nazarick' }), 'tomb');
  assert.equal(W('Market', { region: 'capital' }), 'capital');
  assert.equal(W('Plaza', { region: 'arwintar' }), 'empire');
  assert.equal(W('Hall', { region: 'dwarves' }), 'dwarves');
  // a cue still to be made borrows a neighbour's tracks, so nothing goes silent
  assert.ok(cueTracks('tomb_suite', have).length > 0 && cueTracks('empire', have).length > 0);
});
