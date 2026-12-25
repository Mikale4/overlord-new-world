// Links between players' browsers, for co-op worlds (game/coop.js).
//
// No server of ours: the same setup as the author's other online games (Knock//Back, BLOCKADE).
// - Browsers connect to each other directly (WebRTC, through PeerJS: the free PeerJS service only introduces them).
//   The player who opens a co-op world (its host) can be reached at a name made from the world's room code; everyone
//   else connects to the host, and the host passes on what each of them sends.
// - Open co-op worlds are listed on two free public MQTT brokers: each host keeps a short note there (the world's
//   name, the host's name, how many are in it, the day), which the broker wipes when the host's browser goes away.
//   Only what the list shows goes there.
// Both libraries come with the game (vendor/peerjs, vendor/mqtt), with the public copies as a fallback.
//
// For tests, window.OVERLORD_NET can point PeerJS at another signalling server ({ peer: { host, port, path, secure } }),
// the list at other brokers ({ brokers: [...] }), or say { local: true }: pages of one browser then talk over a
// BroadcastChannel, with no network at all.

export const VERSION = 'onw-coop-16';
const PEER_JS = ['vendor/peerjs/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
const MQTT_JS = ['vendor/mqtt/mqtt.min.js', 'https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js', 'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js'];
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const PREFIX = 'overlord-nw-coop-';
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PART = 30000; // characters in one piece of a long message (a world is hundreds of thousands)

const cfg = () => (typeof window !== 'undefined' && window.OVERLORD_NET) || {};
export const isLocal = () => !!cfg().local;
export const makeCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
export const validCode = (c) => /^[A-Z0-9]{5}$/.test(String(c || ''));
const rid = () => Math.floor(Math.random() * 2147483647).toString(36) + Math.floor(Math.random() * 2147483647).toString(36);

function loadScript(urls, ok) {
  return new Promise((res, rej) => {
    if (ok()) return res();
    let i = 0;
    const next = () => {
      if (i >= urls.length) return rej(new Error('Couldn\'t load what online play needs. Check your internet connection.'));
      const s = document.createElement('script'); s.src = urls[i++]; s.async = true;
      s.onload = () => (ok() ? res() : next()); s.onerror = next; document.head.appendChild(s);
    };
    next();
  });
}
const PeerC = () => window.Peer || window.peerjs?.Peer;
// Let go of a PeerJS peer for good. (Its destroy() says "disconnected" before it counts as destroyed: the handler
// that reconnects after a dropped line must not bring it back, holding its id.)
const shut = (peer) => { if (!peer || peer.shut) return; peer.shut = true; try { peer.destroy(); } catch { /* gone */ } };
// The line to the service that introduces players dropped: back on it in a moment, unless let go of meanwhile.
const keepUp = (peer) => peer.on('disconnected', () => setTimeout(() => { try { if (!peer.stopping && !peer.shut && !peer.destroyed && peer.disconnected) peer.reconnect(); } catch { /* fine */ } }, 1500));
const loadPeer = () => loadScript(PEER_JS, () => !!PeerC());
const loadMqtt = () => loadScript(MQTT_JS, () => !!window.mqtt);

// What went wrong, in words a player can act on (PeerJS error types).
export const why = (e) => ({
  'peer-unavailable': 'No open world with that code. Its host may have closed it, or check the code.',
  network: 'Couldn\'t reach the service that connects players. Check your connection and try again.',
  'server-error': 'The service that connects players is having trouble. Try again in a minute.',
  'socket-error': 'Couldn\'t reach the service that connects players. Check your connection and try again.',
  'socket-closed': 'Lost the service that connects players. Try again.',
  'browser-incompatible': 'This browser can\'t connect to other players. Try Chrome, Edge, Firefox or Safari.',
  webrtc: 'The connection failed. Some networks (school or work Wi-Fi, some mobile data) block it.',
})[e?.type] || (e?.message && !e.type ? e.message : 'Connection problem' + (e?.type ? ` (${e.type})` : '') + '. Try again.');

// ---------------------------------------------------------------------------------------------- one link
// A link to one other player: messages are objects, sent as JSON; a long one goes in pieces and is put back together
// on the other side (a data channel takes a limited size at once).
export class Conn {
  constructor(raw, peerId, meta) {
    this.raw = raw; this.peer = peerId; this.meta = meta || {};
    this.open = false; this.parts = new Map();
    this.onData = null; this.onClose = null; this.onOpen = null;
  }
  send(msg) {
    if (!this.open) return false;
    const s = JSON.stringify(msg);
    try {
      if (s.length <= PART) this.raw.send(s);
      else {
        const id = rid(), n = Math.ceil(s.length / PART);
        for (let i = 0; i < n; i++) this.raw.send(JSON.stringify({ _p: id, i, n, s: s.slice(i * PART, (i + 1) * PART) }));
      }
      return true;
    } catch (e) { console.warn('send failed', e); return false; }
  }
  got(data) {
    let m;
    try { m = typeof data === 'string' ? JSON.parse(data) : data; } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m._p) {
      const P = this.parts.get(m._p) || { n: m.n, got: 0, s: [] };
      if (!(m.n > 0 && m.n < 2000 && m.i >= 0 && m.i < m.n) || P.s[m.i] != null) return;
      P.s[m.i] = String(m.s); P.got++;
      this.parts.set(m._p, P);
      if (P.got < P.n) return;
      this.parts.delete(m._p);
      try { m = JSON.parse(P.s.join('')); } catch { return; }
    }
    try { this.onData?.(m); } catch (e) { console.error(e); }
  }
  opened() { if (this.open) return; this.open = true; this.onOpen?.(); }
  closed() { if (!this.open && this.dead) return; this.open = false; if (this.dead) return; this.dead = true; this.onClose?.(); }
  close() { try { this.raw.close(); } catch { /* gone */ } this.closed(); }
  // Close it once what was sent last has arrived. (Closing a link at once throws away what is still on its way: a
  // leaving player's character, sent to be kept by the world, was lost.) The other side is told 'bye' and closes it;
  // one that does not know the word: when nothing has been waiting to go out for half a second. FINISH ms at the most.
  finish() {
    if (this.ending) return;
    if (!this.open) { this.close(); return; }
    this.ending = true;
    this.send({ t: 'bye' });
    let still = 0, n = 0;
    const T = setInterval(() => {
      still = (this.raw.dataChannel?.bufferedAmount || 0) + (this.raw.bufferSize || 0) > 0 ? 0 : still + 1;
      if (this.open && still < 5 && ++n < FINISH / 100) return;
      clearInterval(T);
      this.close();
    }, 100);
  }
}
const FINISH = 6000;

// ---------------------------------------------------------------------------------------------- local (tests)
// Pages of one browser, over a BroadcastChannel: the same calls, no network.
class LocalNet {
  constructor() {
    this.ch = new BroadcastChannel('overlord-nw-coop-local');
    this.me = 'L' + rid();
    this.hosting = new Map(); // code -> onConn
    this.conns = new Map(); // link id -> Conn
    this.ch.onmessage = (e) => this.got(e.data);
  }
  post(m) { this.ch.postMessage({ ...m, from: this.me }); }
  got(m) {
    if (!m || m.from === this.me) return;
    if (m.k === 'connect' && this.hosting.has(m.code)) {
      const c = this.wrap(m.cid, m.from, m.meta);
      this.post({ k: 'accept', cid: m.cid, to: m.from });
      c.opened();
      this.hosting.get(m.code)(c);
    } else if (m.to === this.me && m.k === 'accept') { const c = this.conns.get(m.cid); if (c) { c.peer = m.from; c.opened(); } }
    else if (m.to === this.me && m.k === 'msg') this.conns.get(m.cid)?.got(m.s);
    else if (m.to === this.me && m.k === 'bye') { const c = this.conns.get(m.cid); this.conns.delete(m.cid); c?.closed(); }
  }
  wrap(cid, other, meta) {
    const net = this;
    const raw = { send: (s) => net.post({ k: 'msg', cid, to: c.peer, s }), close: () => { net.post({ k: 'bye', cid, to: c.peer }); net.conns.delete(cid); } };
    const c = new Conn(raw, other, meta);
    this.conns.set(cid, c);
    return c;
  }
}
let local = null;
const localNet = () => (local ||= new LocalNet());

// ---------------------------------------------------------------------------------------------- hosting
// Open a world for others to join under a room code: onConn(conn) for each player who connects. Resolves with
// { code, close() } once others can reach it; a code already in use is swapped for a fresh one.
// With keep, the code must stay the world's own: in use, it fails with e.inUse instead (the world is open already).
export async function host(code, onConn, { keep = false } = {}) {
  if (isLocal()) {
    const L = localNet();
    if (keep && L.hosting.has(code)) { const e = new Error('in use'); e.inUse = true; throw e; }
    L.hosting.set(code, onConn);
    const stop = () => { if (L.hosting.get(code) === onConn) L.hosting.delete(code); };
    return { code, id: L.me, stop, close: stop };
  }
  await loadPeer();
  const P = PeerC();
  for (let tries = 0; tries < 4; tries++) {
    const peer = new P(PREFIX + code, { debug: 0, ...(cfg().peer || {}) });
    const r = await new Promise((res) => {
      peer.on('open', (id) => res({ ok: id }));
      peer.on('error', (e) => res({ err: e }));
    });
    if (r.err) {
      shut(peer);
      if (r.err.type === 'unavailable-id') {
        if (keep) { const e = new Error('in use'); e.inUse = true; throw e; }
        code = makeCode(); continue;
      }
      throw new Error(why(r.err));
    }
    peer.on('connection', (dc) => {
      const c = new Conn(dc, dc.peer, dc.metadata);
      dc.on('open', () => c.opened());
      dc.on('data', (d) => c.got(d));
      dc.on('close', () => c.closed());
      dc.on('error', () => c.closed());
      onConn(c);
      if (dc.open) c.opened();
    });
    peer.on('error', (e) => { if (e.type !== 'peer-unavailable') console.warn('coop host:', why(e)); });
    keepUp(peer);
    return { code, id: r.ok, stop() {
      // Release the room code while existing connections flush their close notice.
      peer.stopping = true;
      try { peer.disconnect(); } catch { /* already disconnected */ }
    }, close: () => shut(peer) };
  }
  throw new Error('Couldn\'t open the world for others. Try again.');
}

// ---------------------------------------------------------------------------------------------- joining
// Connect to the host of the world with this code. Resolves with the open Conn (whose close() also lets go of the
// connection service), or fails with words to show.
export async function join(code, meta = {}) {
  if (isLocal()) {
    const L = localNet(), cid = rid();
    const c = L.wrap(cid, null, meta);
    return new Promise((res, rej) => {
      const t = setTimeout(() => { L.conns.delete(cid); rej(Object.assign(new Error(why({ type: 'peer-unavailable' })), { offline: true })); }, 4000);
      c.onOpen = () => { clearTimeout(t); res(c); }; // (the host's id is learnt from its answer: LocalNet.got)
      L.post({ k: 'connect', code, cid, meta });
    });
  }
  await loadPeer();
  const P = PeerC(), peer = new P({ debug: 0, ...(cfg().peer || {}) });
  return new Promise((res, rej) => {
    let done = false;
    const fail = (text, offline = false) => { if (done) return; done = true; shut(peer); rej(Object.assign(new Error(text), { offline })); };
    const t = setTimeout(() => fail(`No answer from world ${code}. Its host may have closed it, or check the code.`), 15000);
    peer.on('error', (e) => { if (!done) { clearTimeout(t); fail(why(e), e.type === 'peer-unavailable'); } });
    keepUp(peer);
    peer.on('open', () => {
      const dc = peer.connect(PREFIX + code, { reliable: true, serialization: 'raw', metadata: meta });
      const c = new Conn(dc, dc.peer, meta);
      const close = c.close.bind(c);
      c.close = () => { close(); setTimeout(() => shut(peer), 250); };
      dc.on('open', () => { if (done) return; done = true; clearTimeout(t); c.opened(); res(c); });
      dc.on('data', (d) => c.got(d));
      dc.on('close', () => { c.closed(); shut(peer); });
      dc.on('error', () => c.closed());
    });
  });
}

// ---------------------------------------------------------------------------------------------- the list of open worlds
// Each host keeps a note about its world (retained, refreshed every 10 s) on two free public MQTT brokers; the broker
// deletes it when the host's browser goes away (its "last will"). The list subscribes to all of them.
const TOPIC = `overlord-nw/${VERSION}/worlds/`;
export const Dir = {
  rooms: new Map(), subs: null, pub: null, state: 'off', onChange: null,
  changed() { try { Dir.onChange?.(); } catch (e) { console.error(e); } },
  got(code, r) {
    if (!validCode(code)) return;
    if (!r) { if (Dir.rooms.delete(code)) Dir.changed(); return; }
    if (typeof r !== 'object' || r.v !== VERSION || typeof r.name !== 'string' || typeof r.host !== 'string') return;
    if (!(Math.abs(Date.now() - r.ts) < 45000)) return;
    const old = Dir.rooms.get(code);
    if (old && old.ts > r.ts) return;
    Dir.rooms.set(code, { code, name: r.name.slice(0, 32), host: r.host.slice(0, 24), n: Math.max(1, Math.min(10, r.n | 0)), max: 10, day: r.day | 0, open: !!r.open, ts: r.ts, seen: performance.now() });
    Dir.changed();
  },
  prune() { const now = performance.now(); let ch = false; for (const [k, r] of Dir.rooms) if (now - r.seen > 35000) { Dir.rooms.delete(k); ch = true; } if (ch) Dir.changed(); },
  async browse() {
    if (Dir.subs) return;
    Dir.subs = []; Dir.state = 'connecting'; Dir.changed();
    clearInterval(Dir.pruneT); Dir.pruneT = setInterval(Dir.prune, 4000);
    if (isLocal()) {
      const L = localNet(), on = L.ch.onmessage;
      L.ch.onmessage = (e) => { const m = e.data; if (m?.k === 'room') Dir.got(m.code, m.info); on(e); };
      Dir.subs = [{ end: () => { L.ch.onmessage = on; } }];
      Dir.state = 'up'; Dir.changed();
      L.post({ k: 'roomask' });
      return;
    }
    try { await loadMqtt(); } catch { if (Dir.subs) { Dir.subs = null; Dir.state = 'down'; Dir.changed(); } return; }
    if (!Dir.subs) return; // stopped meanwhile
    Dir.subs = (cfg().brokers || BROKERS).map((url) => {
      const c = window.mqtt.connect(url, { clientId: 'onwl_' + rid(), keepalive: 30, reconnectPeriod: 5000, connectTimeout: 8000, clean: true });
      c.on('connect', () => { c.subscribe(TOPIC + '+'); if (Dir.state !== 'up') { Dir.state = 'up'; Dir.changed(); } });
      c.on('message', (t, m) => { const s = String(m); let r = null; try { r = s ? JSON.parse(s) : null; } catch { return; } Dir.got(t.slice(TOPIC.length), r); });
      c.on('error', () => {});
      return c;
    });
    setTimeout(() => { if (Dir.subs && Dir.state === 'connecting') { Dir.state = 'down'; Dir.changed(); } }, 10000);
  },
  stopBrowse() {
    clearInterval(Dir.pruneT);
    for (const c of Dir.subs || []) { try { c.end(true); } catch { /* fine */ } }
    Dir.subs = null; Dir.rooms.clear(); Dir.state = 'off';
  },
  // hosting: the note about your world, kept fresh; gone when you close it (or your browser goes away)
  async host(code, info) {
    Dir.stopHost();
    const topic = TOPIC + code, P = Dir.pub = { topic, code, info, clients: [] };
    if (isLocal()) {
      const L = localNet(), on = L.ch.onmessage;
      const say = () => { const i = P.info(); L.post({ k: 'room', code, info: i ? { ...i, v: VERSION, ts: Date.now() } : null }); };
      L.ch.onmessage = (e) => { if (e.data?.k === 'roomask' && Dir.pub === P) say(); on(e); };
      P.say = say; P.t = setInterval(say, 2000); say();
      P.clients = [{ end: () => { L.ch.onmessage = on; L.post({ k: 'room', code, info: null }); } }];
      return;
    }
    try { await loadMqtt(); } catch { return; }
    if (Dir.pub !== P) return;
    P.clients = (cfg().brokers || BROKERS).map((url) => {
      const c = window.mqtt.connect(url, { clientId: 'onwh_' + rid(), keepalive: 30, reconnectPeriod: 5000, connectTimeout: 8000, clean: true, will: { topic, payload: '', retain: true, qos: 0 } });
      c.on('connect', () => Dir.publish(c)); c.on('error', () => {});
      return c;
    });
    P.t = setInterval(() => Dir.update(), 10000);
  },
  publish(c) { const P = Dir.pub; if (!P) return; const i = P.info(); try { c.publish(P.topic, i ? JSON.stringify({ ...i, v: VERSION, ts: Date.now() }) : '', { retain: true, qos: 0 }); } catch { /* fine */ } },
  update() { const P = Dir.pub; if (!P) return; if (P.say) return P.say(); for (const c of P.clients) if (c.connected) Dir.publish(c); },
  stopHost() {
    const P = Dir.pub; if (!P) return; Dir.pub = null; clearInterval(P.t);
    for (const c of P.clients) {
      if (P.say) { try { c.end(); } catch { /* fine */ } continue; }
      try { if (c.connected) c.publish(P.topic, '', { retain: true, qos: 0 }); } catch { /* fine */ }
      setTimeout(() => { try { c.end(true); } catch { /* fine */ } }, 600);
    }
  },
};
