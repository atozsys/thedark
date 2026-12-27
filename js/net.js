// Direct phone-to-phone link (WebRTC through PeerJS). The PeerJS broker only
// introduces the two browsers; messages never pass through or rest on it.
/* global Peer */

const enc = new TextEncoder();
export const rid = (n = 12) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');

async function proof(...parts) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(JSON.stringify(parts)));
  return btoa(String.fromCharCode(...new Uint8Array(d)));
}

function peerOptions(token) {
  const o = { token, debug: 0 };
  // Local testing only: ?broker=9000 uses a PeerJS server on this machine.
  const port = new URLSearchParams(location.search).get('broker');
  if (port && ['localhost', '127.0.0.1'].includes(location.hostname)) {
    Object.assign(o, { host: 'localhost', port: +port, path: '/', secure: false, config: { iceServers: [] } });
  }
  return o;
}

const TICK = 3000, DEAD = 16000, ATTEMPT = 14000;

// Events: status(text state), ready({newPeer}), data(message), reject(reason)
export class Link {
  constructor({ role, room, pin, cid, on }) {
    Object.assign(this, { role, room, pin, cid, on });
    this.ready = false;
    this.fails = [];
    this.peerCid = null;
    this.stopped = false;
  }

  start() {
    this.lastTick = Date.now();
    this.makePeer();
    this.timer = setInterval(() => this.tick(), TICK);
    this.wake = () => { if (!document.hidden) this.tick(); };
    document.addEventListener('visibilitychange', this.wake);
    addEventListener('online', this.wake);
  }

  stop() {
    this.stopped = true;
    this.ready = false;
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.wake);
    removeEventListener('online', this.wake);
    this.peer?.destroy();
  }

  makePeer() {
    const opts = peerOptions(this.cid);
    const peer = this.role === 'host' ? new Peer(`slambk-${this.room}`, opts) : new Peer(opts);
    this.peer = peer;
    this.peerBorn = Date.now();
    peer.on('open', () => {
      if (this.peer !== peer || this.stopped) return;
      if (!this.ready) this.on.status('waiting');
      if (this.role === 'guest') this.dial();
    });
    peer.on('connection', (c) => (this.role === 'host' ? this.greet(c) : c.close()));
    // Calls are taken only from the person already let in with the PIN.
    peer.on('call', (m) => { if (this.ready && this.conn?.peer === m.peer && this.on.call) this.on.call(m); else m.close(); });
    peer.on('error', (e) => {
      if (this.peer !== peer || this.stopped) return;
      if (e.type === 'peer-unavailable') { this.dialing = null; if (!this.ready) this.on.status('waiting'); return; }
      if (!this.ready) { this.on.status('offline'); peer.destroy(); }
    });
  }

  tick() {
    if (this.stopped) return;
    const now = Date.now();
    // Waking from a frozen tab: give the other side a moment before calling it dead.
    if (now - this.lastTick > TICK * 3) this.seen = Math.max(this.seen || 0, now - DEAD + 6000);
    this.lastTick = now;

    if (this.ready) {
      if (now - this.seen > DEAD) this.drop(this.conn);
      else this.send({ t: 'ping' });
    }
    const p = this.peer;
    if (!p || p.destroyed) return this.makePeer();
    if (p.disconnected) {
      if (this.ready) p.reconnect();
      else { p.destroy(); this.makePeer(); }
      return;
    }
    if (!p.open) {
      if (now - this.peerBorn > ATTEMPT) { p.destroy(); this.makePeer(); }
      return;
    }
    if (this.role === 'guest' && !this.ready) this.dial();
  }

  // ---- guest ----
  dial() {
    if (this.dialing && Date.now() - this.dialing.at < ATTEMPT) return;
    this.dialing?.c.close();
    const c = this.peer.connect(`slambk-${this.room}`, { reliable: true });
    if (!c) return;
    this.dialing = { c, at: Date.now() };
    const mine = rid(20);
    let theirs;
    c.on('open', () => c.send({ t: 'join', cid: this.cid, n: mine }));
    c.on('data', async (m) => {
      if (this.conn === c && this.ready) return this.receive(m);
      if (m?.t === 'challenge') {
        theirs = String(m.n);
        c.send({ t: 'proof', p: await proof('g', this.room, this.pin, mine, theirs) });
      } else if (m?.t === 'welcome') {
        if (m.p !== await proof('h', this.room, this.pin, mine, theirs)) return this.refuse('badpin');
        this.accept(c, m.cid);
      } else if (['badpin', 'locked', 'full'].includes(m?.t)) this.refuse(m.t);
    });
    c.on('close', () => { if (this.dialing?.c === c) this.dialing = null; this.drop(c); });
  }

  refuse(why) { this.stop(); this.on.reject(why); }

  // ---- host ----
  greet(c) {
    const mine = rid(20);
    let join;
    const deny = (t) => { c.send({ t }); setTimeout(() => c.close(), 800); };
    c.on('data', async (m) => {
      if (this.conn === c && this.ready) return this.receive(m);
      if (m?.t === 'join' && !join) {
        join = { cid: String(m.cid), n: String(m.n) };
        c.send({ t: 'challenge', n: mine });
      } else if (m?.t === 'proof' && join) {
        const now = Date.now();
        this.fails = this.fails.filter((x) => now - x < 60000);
        if (this.fails.length >= 5) return deny('locked');
        if (m.p !== await proof('g', this.room, this.pin, join.n, mine)) { this.fails.push(now); return deny('badpin'); }
        // Two seats only. The same guest coming back replaces their stale connection.
        if (this.ready && this.peerCid !== join.cid) return deny('full');
        c.send({ t: 'welcome', cid: this.cid, p: await proof('h', this.room, this.pin, join.n, mine) });
        this.accept(c, join.cid);
      }
    });
    c.on('close', () => this.drop(c));
  }

  // ---- both ----
  accept(c, cid) {
    const old = this.conn;
    this.conn = c;
    this.dialing = null;
    if (old && old !== c) old.close();
    const newPeer = this.peerCid !== null && this.peerCid !== cid;
    this.peerCid = cid;
    this.ready = true;
    this.seen = Date.now();
    this.on.status('live');
    this.on.ready({ newPeer });
  }

  receive(m) {
    this.seen = Date.now();
    if (m && typeof m === 'object' && m.t !== 'ping') this.on.data(m);
  }

  drop(c) {
    if (!c || c !== this.conn) return;
    this.conn = null;
    this.ready = false;
    c.close();
    if (!this.stopped) this.on.status('waiting');
  }

  send(m) {
    if (!this.ready || !this.conn?.open) return false;
    this.conn.send(m);
    return true;
  }

  call(stream) { return this.ready && !this.peer.disconnected ? this.peer.call(this.conn.peer, stream) : null; }

  // Resolves false if the connection changed part-way; the caller resends later.
  async sendFile(id, blob) {
    const c = this.conn, SIZE = 48 * 1024;
    for (let i = 0; i * SIZE < blob.size; i++) {
      const d = await blob.slice(i * SIZE, (i + 1) * SIZE).arrayBuffer();
      while (this.conn === c && this.ready && (c.dataChannel.bufferedAmount > 5e5 || c.bufferSize > 0)) {
        await new Promise((r) => setTimeout(r, 25));
      }
      if (this.conn !== c || !this.ready) return false;
      c.send({ t: 'chunk', id, i, d });
    }
    return true;
  }
}
