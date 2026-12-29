// Accounts and storage (Supabase). Everything private is encrypted here first:
// the database only ever receives text it cannot read.
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('cloud');
const BASE = LOCAL ? `http://localhost:${+LOCAL}` : 'https://azcgleigmbvjamalrbwu.supabase.co';
const KEY = 'sb_publishable_6I2efAjFbnYhrMoZDiAbsw_qwwwxvrk'; // public by design; the functions behind it check who you are
const STORE = 'dark.me';

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u) => { const b = new Uint8Array(u); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const hex = (u) => Array.from(new Uint8Array(u), (b) => b.toString(16).padStart(2, '0')).join('');

export class CloudError extends Error { constructor(kind, text) { super(text || kind); this.kind = kind; } }
async function rpc(name, args = {}) {
  let r;
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000);
  try {
    r = await fetch(`${BASE}/rest/v1/rpc/thedark_${name}`, { method: 'POST', signal: stop.signal, headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify(args) });
    const text = await r.text(), body = text ? JSON.parse(text) : null;
    if (r.ok) return body;
    const why = String(body?.message || '');
    if (why.includes('signed out')) { onSignedOut?.(); throw new CloudError('signedout'); }
    if (body?.code === 'PGRST202' || r.status === 404) throw new CloudError('setup');
    throw new CloudError(why.includes('full') ? 'full' : why.includes('no access') ? 'access' : 'server', why);
  } catch (e) { throw e instanceof CloudError ? e : new CloudError('offline'); } finally { clearTimeout(t); }
}
let onSignedOut = null;
export const whenSignedOut = (f) => { onSignedOut = f; };
export const says = (e) => ({ setup: 'The database is not set up yet', offline: 'No connection. Try again.', full: 'This chat is full. Delete some photos or videos first.' }[e.kind] || 'Something went wrong. Try again.');

// ---------- encryption ----------
async function seal(key, tag, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(tag) }, key, data));
  const out = new Uint8Array(12 + d.length); out.set(iv); out.set(d, 12);
  return b64(out);
}
const unseal = async (key, tag, s) => { const u = un(s); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: enc.encode(tag) }, key, u.subarray(12)); };
const sealJson = (k, tag, o) => seal(k, tag, enc.encode(JSON.stringify(o)));
const openJson = async (k, tag, s) => { try { return s ? JSON.parse(dec.decode(await unseal(k, tag, s))) : null; } catch { return null; } };
const aes = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function stretch(secret, info, bytes) {
  const k = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('thedark'), info: enc.encode(info) }, k, bytes * 8));
}
// One password makes two things: proof for the server, and the key to your private key.
// The password itself never leaves the phone.
async function fromPassword(user, pass) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: enc.encode(`thedark|${user}`), iterations: 300000 }, k, 512));
  return { proof: hex(bits.subarray(0, 32)), lock: await aes(bits.subarray(32)) };
}
const EC = { name: 'ECDH', namedCurve: 'P-256' };

// ---------- account ----------
export let me = null; // { username, name, bio, look, hidden, admin, token, pub, jwk, priv, own }
const keepMe = () => { const { priv, own, ...plain } = me; localStorage.setItem(STORE, JSON.stringify(plain)); };
async function become(o) {
  const priv = await crypto.subtle.importKey('jwk', o.jwk, EC, false, ['deriveBits']);
  me = { ...o, priv, own: await aes(await stretch(un(o.jwk.d.replace(/-/g, '+').replace(/_/g, '/')), 'own', 32)) };
  pairs.clear();
}
export async function resume() { try { await become(JSON.parse(localStorage.getItem(STORE))); return true; } catch { me = null; return false; } }
export async function signup(username, pass, name, look) {
  const { proof, lock } = await fromPassword(username, pass);
  const pair = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey), pub = b64(await crypto.subtle.exportKey('raw', pair.publicKey));
  const r = await rpc('signup', { p_user: username, p_secret: proof, p_name: name, p_look: look, p_pub: pub, p_vault: await sealJson(lock, 'vault', jwk) });
  if (!r.ok) return r;
  await become({ username, name, bio: '', look, hidden: false, admin: false, token: r.token, pub, jwk });
  keepMe();
  return r;
}
export async function login(username, pass) {
  const { proof, lock } = await fromPassword(username, pass);
  const r = await rpc('login', { p_user: username, p_secret: proof });
  if (!r.ok) return r;
  const jwk = await openJson(lock, 'vault', r.vault);
  if (!jwk) return { ok: false, why: 'wrong' };
  await become({ username, name: r.name, bio: r.bio, look: r.look, hidden: r.hidden, admin: r.admin, token: r.token, pub: r.pub, jwk });
  keepMe();
  return r;
}
export async function logout(tell = true) {
  const t = me?.token;
  me = null; pairs.clear();
  for (const k of Object.keys(localStorage)) if (k === STORE || k === 'dark.pals' || k.startsWith('dark.match.') || k.startsWith('dark.draft.') || k.startsWith('dark.read.')) localStorage.removeItem(k);
  if (window.caches) await caches.delete('dark-files').catch(() => {});
  if (!tell || !t) return;
  try {
    const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
    if (sub) { await rpc('undevice', { p_endpoint: sub.endpoint }); await sub.unsubscribe(); }
  } catch { /* the server forgets dead devices by itself */ }
  await rpc('logout', { p_token: t }).catch(() => {});
}
export async function saveProfile(patch) {
  const n = { ...me, ...patch };
  await rpc('profile', { p_token: me.token, p_name: n.name, p_bio: n.bio, p_look: n.look, p_hidden: n.hidden });
  Object.assign(me, patch); keepMe();
}
export async function changePassword(old, next) {
  const a = await fromPassword(me.username, old), b = await fromPassword(me.username, next);
  return rpc('password', { p_token: me.token, p_old: a.proof, p_new: b.proof, p_vault: await sealJson(b.lock, 'vault', me.jwk) });
}
export async function checkPassword(pass) {
  const r = await rpc('login', { p_user: me.username, p_secret: (await fromPassword(me.username, pass)).proof });
  // Checking signs in once more; do not leave that extra sign-in open.
  if (r.ok) rpc('logout', { p_token: r.token }).catch(() => {});
  return !!r.ok;
}
export const deleteMe = async (pass) => rpc('delete_me', { p_token: me.token, p_secret: (await fromPassword(me.username, pass)).proof });

// ---------- people ----------
// Two accounts always arrive at the same secrets, and nobody else can.
const pairs = new Map();
export function pairWith(p) {
  const id = `${p.username}|${p.pub}`;
  if (!pairs.has(id)) pairs.set(id, (async () => {
    const theirs = await crypto.subtle.importKey('raw', un(p.pub), EC, false, []);
    const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: theirs }, me.priv, 256);
    const names = [me.username, p.username].sort(), info = names.join('|');
    const abc = 'abcdefghijkmnpqrstuvwxyz23456789', who = names[0] === me.username ? 'h' : 'g';
    const word = async (x, n) => Array.from(await stretch(shared, `${info}|${x}`, n), (v) => abc[v % 32]).join('');
    return { who, room: await word('room', 24), live: await word('live', 24), secret: hex(await stretch(shared, `${info}|secret`, 32)), pin: await word('pin', 24), cid: await word(`cid-${who}`, 20), key: await aes(await stretch(shared, `${info}|key`, 32)) };
  })());
  return pairs.get(id);
}
const labels = async (p, l) => ({ p_mine: await sealJson(me.own, `mine|${p.username}`, { ...l, pub: p.pub }), p_note: l.show ? await sealJson((await pairWith(p)).key, `note|${me.username}`, { as: l.as }) : '' });
export const ask = async (p, l) => rpc('ask', { p_token: me.token, p_user: p.username, ...await labels(p, l) });
export const relabel = async (p, l) => rpc('label', { p_token: me.token, p_user: p.username, ...await labels(p, l) });
export async function people() {
  const list = await rpc('people', { p_token: me.token });
  return Promise.all(list.map(async (p) => {
    const mine = (await openJson(me.own, `mine|${p.username}`, p.mine)) || {};
    const note = p.note ? await pairWith(p).then((k) => openJson(k.key, `note|${p.username}`, p.note)).catch(() => null) : null;
    // Your phone remembers their key. If the server ever hands out another one, say so.
    return { ...p, mine, note: note || {}, swapped: !!mine.pub && mine.pub !== p.pub };
  }));
}
export const find = (q) => rpc('find', { p_token: me.token, p_q: q });
export const unfriend = (u, block) => rpc('unfriend', { p_token: me.token, p_user: u, p_block: !!block });
export const report = (u, why) => rpc('report', { p_token: me.token, p_user: u, p_reason: why });
export const blocklist = () => rpc('blocklist', { p_token: me.token });
export const unblock = (u) => rpc('unblock', { p_token: me.token, p_user: u });
export const admin = () => rpc('admin', { p_token: me.token });
export const adminDo = (what, user, id) => rpc('admin_do', { p_token: me.token, p_what: what, p_user: user || null, p_report: id || null });

const readKey = (room) => `dark.read.${room}`;
export const readUpTo = (room) => +localStorage.getItem(readKey(room)) || 0;
export const markRead = (room, seq) => { if (seq > readUpTo(room)) { try { localStorage.setItem(readKey(room), seq); } catch { /* only affects the badge */ } } };
// Unread counts and last messages for the chat list.
export async function news(friends) {
  const ks = await Promise.all(friends.map(pairWith));
  if (!ks.length) return new Map();
  const rows = await rpc('news', { p_token: me.token, p_rooms: ks.map((k) => ({ room: k.room, secret: k.secret, who: k.who, after: readUpTo(k.room) })) });
  const out = new Map();
  await Promise.all(rows.map(async (r) => {
    const i = ks.findIndex((k) => k.room === r.room);
    // The id is inside the encrypted text's tag, so the preview is packed with its own.
    const last = r.last_body ? await openAny(ks[i].key, r.last_who, r.last_body) : null;
    out.set(friends[i].username, { unread: r.unread, last: last && { ...last, me: r.last_who === ks[i].who }, age: r.age_s, seq: r.last_seq });
  }));
  return out;
}
const openAny = (key, who, s) => openJson(key, `m|${who}`, s);

// ---------- live line ----------
// Each side seals with its own letter, so a message cannot be bounced back to its sender.
export const sealLive = (k, m) => sealJson(k.key, `live|${k.who}`, m);
export const openLive = (k, x) => openJson(k.key, `live|${k.who === 'h' ? 'g' : 'h'}`, x);
export const realtimeUrl = () => `${BASE.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${KEY}&vsn=1.0.0`;

// ---------- one chat ----------
const PIECE = 2_000_000;
export class Room {
  constructor(keys) { Object.assign(this, keys); this.after = 0; }
  // Messages carry their own id inside; everything else is tied to its id.
  tag(id, who) { return id.startsWith('m:') ? `m|${who}` : `${id}|${who}`; }
  open() { return rpc('open', { p_token: me.token, p_room: this.room, p_secret: this.secret }); }
  call(name, args) { return rpc(name, { p_room: this.room, p_secret: this.secret, ...args }); }
  async put(id, data, ttl = null) { return this.call('put', { p_id: id, p_who: this.who, p_body: await sealJson(this.key, this.tag(id, this.who), data), p_ttl: ttl }); }
  async since() {
    const rows = await this.call('since', { p_who: this.who, p_after: this.after });
    const out = await Promise.all(rows.map(async (r) => ({ ...r, mine: r.who === this.who, data: r.body ? await openJson(this.key, this.tag(r.id, r.who), r.body) : null })));
    return { rows: out, done: () => { if (rows.length) this.after = Math.max(this.after, rows[rows.length - 1].seq); }, more: rows.length === 1000 };
  }
  del(ids) { return this.call('delete', { p_ids: ids }); }
  burnAll() { return this.call('burn'); }
  async putFile(id, blob, ttl) {
    for (let i = 0; i * PIECE < blob.size; i++) {
      const f = `f:${id}:${i}`, body = await seal(this.key, `${f}|${this.who}`, await blob.slice(i * PIECE, (i + 1) * PIECE).arrayBuffer());
      await this.call('put', { p_id: f, p_who: this.who, p_body: body, p_ttl: ttl });
    }
  }
  // Kept files stay in this browser's cache, still encrypted, so they are not downloaded every time.
  async getFile(id, who, size, mime, keep) {
    const parts = [], box = keep && window.caches ? await caches.open('dark-files').catch(() => null) : null;
    for (let i = 0; i < pieces(size); i++) {
      const f = `f:${id}:${i}`, at = `/dark-files/${this.room}/${id}/${i}`;
      let body = await (await box?.match(at).catch(() => null))?.text();
      if (!body) {
        body = await this.call('file', { p_id: f });
        if (!body) throw new CloudError('gone');
        await box?.put(at, new Response(body)).catch(() => {});
      }
      parts.push(await unseal(this.key, `${f}|${who}`, body));
    }
    return new Blob(parts, { type: mime });
  }
  async forgetFiles(gone) { // gone(id) decides
    if (!window.caches || !(await caches.has('dark-files'))) return;
    const box = await caches.open('dark-files');
    for (const q of await box.keys()) { const [, , room, id] = new URL(q.url).pathname.split('/'); if (room === this.room && gone(id)) await box.delete(q); }
  }
}
export const pieces = (size) => Math.ceil(size / PIECE);

// ---------- notifications when the app is closed ----------
const PUSH = `${BASE}/functions/v1/thedark-push`;
export async function registerDevice() {
  if (!me || !('PushManager' in window) || Notification.permission !== 'granted') return false;
  try {
    const { key } = await (await fetch(PUSH, { headers: { apikey: KEY } })).json();
    if (!key) return false;
    const pm = (await navigator.serviceWorker.ready).pushManager, raw = un(key.replace(/-/g, '+').replace(/_/g, '/'));
    let sub = await pm.getSubscription();
    if (sub && sub.options.applicationServerKey && b64(sub.options.applicationServerKey) !== b64(raw)) { await sub.unsubscribe(); sub = null; }
    sub ||= await pm.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
    await rpc('device', { p_token: me.token, p_endpoint: sub.endpoint });
    return true;
  } catch { return false; } // works again as soon as the function is there
}
const rung = new Map();
export function ring(username, gap = 15000) {
  if (!me || Date.now() - (rung.get(username) || 0) < gap) return;
  if (gap) rung.set(username, Date.now()); // a friend request does not hold back the first message
  fetch(PUSH, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ token: me.token, to: username }) }).catch(() => {});
}
