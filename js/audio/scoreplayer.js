// Plays the recorded score (audio/score.js): the cue that fits what the player is doing, its tracks in turn, each
// crossfaded into the next a few seconds before it ends so a place never stops or repeats with a seam. music/index.json
// (tools/music/index.mjs) lists the tracks that exist, with their lengths and a gain that evens out their loudness.
// Where a cue has no track (or the file will not load), update() returns false and the generative score plays instead.
import { pickCue, cueTracks, TRACKS } from './score.js';
import { fadeGain } from './soundtrack.js';

const BATTLE = /^battle|^theme_/;
const fadeFor = (cue) => (BATTLE.test(cue) ? 0.9 : 3);

export class ScorePlayer {
  constructor(sound) {
    this.sound = sound;
    this.have = new Set(); this.info = new Map(); this.bad = new Set();
    this.cue = null; this.voice = null; this.turn = {}; this.ducked = 0; this.resume = {};
  }

  async load(base = new URL('../../music/', import.meta.url)) {
    this.base = base;
    const r = await fetch(new URL('index.json', base), { cache: 'no-cache' });
    if (!r.ok) throw new Error('No recorded score.');
    const data = await r.json();
    for (const t of data.tracks || []) {
      if (!TRACKS.some((x) => x.id === t.id) || !(t.duration > 5)) continue;
      this.have.add(t.id); this.info.set(t.id, t);
    }
  }
  ready() { return this.have.size > 0; }
  usable() { const h = new Set([...this.have].filter((id) => !this.bad.has(id))); return h; }

  // Called with the sound context every quarter second. True while the recorded score has this moment covered.
  update(ctx, on = true) {
    if (!on || !this.ready() || !this.sound.ok()) { if (!on) this.stop(1.5); return false; }
    const cue = pickCue(ctx);
    const list = cueTracks(cue, this.usable());
    if (!list.length) { if (this.voice) this.stop(fadeFor(cue)); this.cue = cue; return false; }
    if (cue !== this.cue) {
      this.cue = cue;
      // a new fight takes the next battle piece; a place picks up where it left off in its rotation
      if (!this.voice || this.voice.cue !== cue || !list.some((t) => t.id === this.voice.id)) this.play(cue, list, fadeFor(cue));
      return true;
    }
    const v = this.voice;
    if (!v) { this.play(cue, list, fadeFor(cue)); return true; }
    // near the end of its body (index.json loopEnd: before any ringing close): the next track of the cue, or the same
    // again from its loopStart, comes in under it
    const end = this.info.get(v.id)?.loopEnd || v.audio.duration, x = BATTLE.test(cue) ? 2 : 3.5;
    if (v.started && end && v.audio.currentTime > end - x && !v.handing) { v.handing = true; this.play(cue, list, x); }
    return true;
  }

  play(cue, list, fade) {
    const old = this.voice;
    // leaving a place mid-piece: it goes on from there when you come back (a fight always starts afresh)
    if (old && !old.handing && old.started && !BATTLE.test(old.cue)) this.resume[old.cue] = { id: old.id, pos: old.audio.currentTime };
    const back = !old?.handing && this.resume[cue];
    delete this.resume[cue];
    let t = back && list.find((x) => x.id === back.id);
    if (!t) {
      const i = (this.turn[cue] ?? Math.floor(Math.random() * list.length)) % list.length;
      this.turn[cue] = i + 1;
      t = list[i];
    }
    const c = this.sound.ctx, audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';
    // where to start: where you left it, or where the piece is at full voice (a media fragment, so the seek happens
    // as it loads)
    const from = back && t.id === back.id ? back.pos : this.info.get(t.id)?.loopStart || 0;
    audio.src = new URL(`${t.id}.mp3`, this.base).href + (from > 0 ? `#t=${from.toFixed(2)}` : '');
    const node = c.createMediaElementSource(audio), gain = c.createGain();
    gain.gain.value = 0;
    node.connect(gain); gain.connect(this.sound.bus.music);
    const v = { id: t.id, cue, audio, node, gain, started: false, level: this.info.get(t.id)?.gain ?? 0.5 };
    this.voice = v;
    const failed = () => {
      this.bad.add(t.id);
      this.dispose(v);
      if (this.voice === v) { this.voice = null; this.cue = null; }
    };
    audio.onerror = failed;
    audio.onended = () => { if (this.voice === v) { this.voice = null; this.cue = null; } this.dispose(v); };
    audio.play().then(() => {
      v.started = true;
      if (this.voice !== v) return;
      const now = c.currentTime;
      gain.gain.setValueAtTime(0, now);
      if (this.ducked > now) { gain.gain.linearRampToValueAtTime(0.0001, now + 0.2); gain.gain.setTargetAtTime(v.level, this.ducked, 1); }
      else gain.gain.linearRampToValueAtTime(v.level, now + fade);
      if (old) this.release(old, fade);
    }).catch(failed);
    if (old && !old.started) this.release(old, 0);
  }

  release(v, seconds) {
    if (!v || v.gone) return;
    const now = this.sound.ctx.currentTime;
    fadeGain(v.gain.gain, 0, now, seconds);
    setTimeout(() => this.dispose(v), seconds * 1000 + 150);
  }
  dispose(v) {
    if (v.gone) return;
    v.gone = true;
    v.audio.onended = v.audio.onerror = null;
    v.audio.pause(); v.audio.removeAttribute('src'); v.audio.load();
    try { v.node.disconnect(); v.gain.disconnect(); } catch { /* already gone */ }
  }
  stop(seconds = 2) { const v = this.voice; this.voice = null; this.cue = null; if (v) this.release(v, seconds); }

  // A one-off piece (victory, defeat, a level gained): the score dips under it and comes back.
  sting(id) {
    if (!this.have.has(id) || this.bad.has(id) || !this.sound.ok()) return false;
    const c = this.sound.ctx, audio = new Audio();
    audio.src = new URL(`${id}.mp3`, this.base).href;
    const node = c.createMediaElementSource(audio), gain = c.createGain();
    gain.gain.value = this.info.get(id)?.gain ?? 0.5;
    node.connect(gain); gain.connect(this.sound.bus.music);
    const len = this.info.get(id)?.duration || 8;
    const now = c.currentTime;
    this.ducked = now + len;
    const v = this.voice;
    if (v?.started) { fadeGain(v.gain.gain, 0.0001, now, 0.25); v.gain.gain.setTargetAtTime(v.level, now + len - 0.5, 1); }
    const done = () => { audio.pause(); audio.removeAttribute('src'); try { node.disconnect(); gain.disconnect(); } catch { /* gone */ } };
    audio.onended = done; audio.onerror = () => { this.bad.add(id); done(); };
    audio.play().catch(() => { this.bad.add(id); done(); });
    return true;
  }

  // The page hidden: the tracks pause with the rest of the sound, and go on where they were.
  pause(hidden) { for (const v of [this.voice]) if (v?.started) { if (hidden) v.audio.pause(); else v.audio.play().catch(() => {}); } }
}
