// The live line between two friends who both have the chat open: typing, live
// games and "look, something new". It goes through Supabase
// Realtime, encrypted here first, and nothing sent on it is stored.
import { sealLive, openLive, realtimeUrl } from './cloud.js';
import { rid } from './net.js';

const PING = 10000, DEAD = 26000;
export class Wire {
  constructor({ keys, on }) { Object.assign(this, { keys, on, me: rid(10), ready: false, seen: 0, n: 0, topic: `realtime:dark-${keys.live}`, out: Promise.resolve(), inn: Promise.resolve() }); }
  start() {
    this.open();
    this.timer = setInterval(() => this.beat(), PING);
    this.wake = () => { if (!document.hidden) { if (!this.ws || this.ws.readyState > 1) this.open(); else this.raw({ t: 'hi' }); } else this.raw({ t: 'hi' }); };
    this.bye = () => this.raw({ t: 'gone' });
    document.addEventListener('visibilitychange', this.wake); addEventListener('online', this.wake); addEventListener('pagehide', this.bye);
  }
  stop() {
    this.stopped = true;
    clearInterval(this.timer); clearTimeout(this.again);
    document.removeEventListener('visibilitychange', this.wake); removeEventListener('online', this.wake); removeEventListener('pagehide', this.bye);
    const ws = this.ws;
    this.raw({ t: 'gone' }); this.out.then(() => setTimeout(() => ws?.close(), 200));
    this.ready = false;
  }
  open() {
    if (this.stopped) return;
    clearTimeout(this.again); this.joined = false;
    if (this.ws) { this.ws.onclose = null; this.ws.close(); }
    const ws = this.ws = new WebSocket(realtimeUrl());
    ws.onopen = () => ws.send(JSON.stringify({ topic: this.topic, event: 'phx_join', ref: '1', join_ref: '1', payload: { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } } }));
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.topic !== this.topic) return;
      if (m.event === 'phx_reply' && m.ref === '1') { if (m.payload?.status === 'ok') { this.joined = true; this.tries = 0; this.raw({ t: 'hi' }); } else ws.close(); }
      if (m.event === 'phx_error' || m.event === 'phx_close') ws.close();
      const x = m.event === 'broadcast' && m.payload?.payload?.x;
      if (typeof x === 'string') this.inn = this.inn.then(() => this.take(x)).catch(() => {});
    };
    ws.onclose = () => { this.joined = false; this.down(); if (!this.stopped) this.again = setTimeout(() => this.open(), Math.min(20000, 1000 * 2 ** (this.tries = (this.tries || 0) + 1))); };
  }
  beat() {
    if (this.joined) { this.ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: 'h' })); this.raw({ t: 'hi' }); }
    if (this.ready && Date.now() - this.seen > DEAD) this.down();
  }
  down() { if (this.ready) { this.ready = false; if (!this.stopped) this.on.status('waiting'); } }
  raw(m) {
    const ws = this.ws;
    if (!this.joined) return;
    const body = { ...m, f: this.me, n: ++this.n, at: Date.now(), z: document.hidden ? 1 : 0 };
    // One after the other, so set-up messages arrive in the order they were sent.
    this.out = this.out.then(async () => { const x = await sealLive(this.keys, body); if (ws.readyState === 1) ws.send(JSON.stringify({ topic: this.topic, event: 'broadcast', ref: 'b', payload: { type: 'broadcast', event: 'x', payload: { x } } })); }).catch(() => {});
  }
  async take(x) {
    const m = await openLive(this.keys, x);
    if (!m || m.f === this.me) return;
    // A replayed old message has a number we have already passed.
    if (m.f === this.peer && m.n <= this.last) return;
    const fresh = m.f !== this.peer;
    if (fresh && m.t === 'gone') return;
    this.peer = m.f; this.last = m.n; this.seen = Date.now(); this.away = !!m.z;
    if (m.t === 'gone') { this.peer = null; return this.down(); }
    if (!this.ready || fresh) { this.ready = true; this.raw({ t: 'hi' }); this.on.status('live'); this.on.ready({ newPeer: false }); }
    if (m.t !== 'hi') this.on.data(m);
  }
  send(m) { if (!this.ready || !this.joined) return false; this.raw(m); return true; }
}
