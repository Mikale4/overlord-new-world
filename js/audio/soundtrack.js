import { SOUNDTRACK_MANIFEST } from './publish-soundtrack.js';

// Local music data lives in its own IndexedDB database, outside game saves and account sync.
export const soundtrackKey = (kind, target) => `${kind}:${String(target).trim().toLowerCase()}`;
const AUDIO_TYPES = { mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav' };

export function fadeGain(param, value, now, seconds) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
  else {
    const current = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
  }
  if (seconds > 0) param.linearRampToValueAtTime(value, now + seconds);
  else param.setValueAtTime(value, now);
}

export function soundtrackKeys({ event, cinematic, phase, battleTitle, battle, boss, characters = [], locations = [] }) {
  return [
    cinematic && phase && soundtrackKey('phase', `${cinematic}/${phase}`),
    event && soundtrackKey('cinematic', event),
    cinematic && soundtrackKey('cinematic', cinematic),
    battleTitle && soundtrackKey('battle', battleTitle),
    ...characters.map((name) => soundtrackKey('character', name)),
    boss && soundtrackKey('battle', 'Boss battles'),
    battle && soundtrackKey('battle', 'All battles'),
    ...locations.map((name) => soundtrackKey('location', name)),
  ].filter(Boolean);
}

export class Soundtrack {
  tracks = new Map();
  assignments = new Map();
  sharedTracks = new Map();
  sharedAssignments = new Map();

  async loadShared() {
    const catalog = new URL('../../' + SOUNDTRACK_MANIFEST, import.meta.url);
    const response = await fetch(catalog, { cache: 'no-cache' });
    if (!response.ok) throw new Error('Could not load the shared soundtrack.');
    const data = await response.json();
    const tracks = new Map();
    for (const [id, track] of Object.entries(data.tracks || {})) {
      if (!/^[a-f0-9-]{32,36}$/.test(id) || !/^soundtrack\/[a-f0-9-]{32,36}\.(mp3|ogg|wav)$/.test(track?.path)) continue;
      tracks.set(id, { ...track, id, url: new URL(track.path.slice('soundtrack/'.length), catalog).href });
    }
    const assignments = new Map();
    for (const rule of Object.values(data.assignments || {})) {
      const track = tracks.get(rule?.trackId);
      if (!track || typeof rule.target !== 'string' || !(rule.start >= 0 && rule.start < track.duration) ||
          !(rule.fade >= 0 && rule.fade <= 10) || !(rule.volume >= 0 && rule.volume <= 1)) continue;
      assignments.set(soundtrackKey(rule.kind, rule.target), { ...rule, url: track.url });
    }
    this.sharedTracks = tracks;
    this.sharedAssignments = assignments;
  }

  async load() {
    if (this.loading) return this.loading;
    this.loading = this.open().then(async (db) => {
      this.db = db;
      const [tracks, assignments] = await Promise.all([
        this.request('tracks', 'readonly', (s) => s.getAll()),
        this.request('assignments', 'readonly', (s) => s.getAll()),
      ]);
      this.tracks = new Map(tracks.map((track) => [track.id, track]));
      this.assignments = new Map(assignments.map((rule) => [rule.key, rule]));
    }).catch((error) => { this.loading = null; throw error; });
    return this.loading;
  }

  open() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('overlord-local-soundtrack', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('tracks', { keyPath: 'id' });
        request.result.createObjectStore('assignments', { keyPath: 'key' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  request(store, mode, action) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(store, mode);
      const request = action(tx.objectStore(store));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error || new Error('Soundtrack storage was interrupted.'));
    });
  }

  async import(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    const type = Object.hasOwn(AUDIO_TYPES, ext) && AUDIO_TYPES[ext];
    if (!type || !file.size) throw new Error('Choose a nonempty MP3, OGG or WAV file.');
    const blob = file.slice(0, file.size, type);
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    let duration;
    try {
      duration = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Reading audio timed out.')), 8000);
        audio.onloadedmetadata = () => { clearTimeout(timeout); resolve(audio.duration); };
        audio.onerror = () => { clearTimeout(timeout); reject(new Error('This browser could not read the audio file.')); };
        audio.preload = 'metadata';
        audio.src = url;
      });
    } finally {
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(url);
    }
    if (!Number.isFinite(duration) || duration <= 0) throw new Error('The audio file has no usable duration.');
    const id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16).padStart(8, '0')).join('');
    const track = { id, name: file.name, duration, blob };
    await this.request('tracks', 'readwrite', (s) => s.put(track));
    this.tracks.set(track.id, track);
  }

  async assign({ kind, target, trackId, start, volume, fade, loop }, previousKey = null) {
    const track = this.tracks.get(trackId);
    const key = soundtrackKey(kind, target);
    if (!target.trim() || !track || !(start >= 0 && start < track.duration) ||
        !(volume >= 0 && volume <= 1) || !(fade >= 0 && fade <= 10)) {
      throw new Error('Choose a target and track, with a start time within the track.');
    }
    const rule = { key, kind, target: target.trim(), trackId, start, volume, fade, loop };
    const moved = previousKey && previousKey !== key;
    await this.request('assignments', 'readwrite', (s) => {
      if (moved) s.delete(previousKey);
      return s.put(rule);
    });
    if (moved) this.assignments.delete(previousKey);
    this.assignments.set(key, rule);
  }

  async unassign(key) {
    await this.request('assignments', 'readwrite', (s) => s.delete(key));
    this.assignments.delete(key);
  }

  async remove(trackId) {
    await new Promise((resolve, reject) => {
      const tx = this.db.transaction(['tracks', 'assignments'], 'readwrite');
      tx.objectStore('tracks').delete(trackId);
      const rules = tx.objectStore('assignments');
      const cursor = rules.openCursor();
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row) return;
        if (row.value.trackId === trackId) row.delete();
        row.continue();
      };
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('Could not remove the track.'));
    });
    this.tracks.delete(trackId);
    for (const [key, rule] of this.assignments) if (rule.trackId === trackId) this.assignments.delete(key);
  }

  select(ctx) {
    for (const key of soundtrackKeys(ctx)) {
      const rule = this.assignments.get(key);
      if (this.tracks.has(rule?.trackId)) return rule;
      const shared = this.sharedAssignments.get(key);
      if (shared) return shared;
    }
    return null;
  }

  update(sound, ctx) {
    const rule = this.select(ctx);
    if (this.wanted !== rule) {
      this.wanted = rule;
      this.start(sound, rule);
    }
    return !!this.active?.playing;
  }

  start(sound, rule) {
    const oldPending = this.pending;
    this.pending = null;
    oldPending?.dispose();
    if (!rule) { this.fadeOut(); return; }
    const audio = new Audio();
    const url = rule.url || URL.createObjectURL(this.tracks.get(rule.trackId).blob);
    const node = sound.ctx.createMediaElementSource(audio);
    const gain = sound.ctx.createGain();
    node.connect(gain);
    gain.connect(sound.bus.music);
    gain.gain.value = 0;
    const track = { gain, fade: rule.fade, playing: false, dispose() {
      audio.onended = audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      node.disconnect();
      gain.disconnect();
      if (!rule.url) URL.revokeObjectURL(url);
    } };
    this.pending = track;
    const failed = () => {
      if (this.pending === track) { this.pending = null; this.fadeOut(); }
      else if (this.active === track) this.active = null;
      else return;
      track.dispose();
    };
    audio.onerror = failed;
    audio.onended = failed;
    audio.loop = rule.loop;
    audio.preload = 'auto';
    audio.src = url;
    audio.currentTime = rule.start;
    audio.play().then(() => {
      if (this.pending !== track) return;
      this.pending = null;
      this.fadeOut(rule.fade);
      this.active = track;
      track.playing = true;
      const now = sound.ctx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(rule.volume, now + rule.fade);
    }).catch(failed);
  }

  fadeOut(seconds = this.active?.fade ?? 0) {
    const track = this.active;
    this.active = null;
    if (!track) return;
    if (!seconds) { track.dispose(); return; }
    const gain = track.gain.gain, now = track.gain.context.currentTime;
    fadeGain(gain, 0, now, seconds);
    setTimeout(() => track.dispose(), seconds * 1000 + 100);
  }
}
