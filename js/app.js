import { $, h, pick, str, lvl, toast, modal, dismiss, whenClosed, sheet, closeBtn, confirmBox, formData, icon, banner } from './ui.js';
import { Wire } from './wire.js';
import { createSlam, PREFILL } from './slam.js';
import { Link, rid } from './net.js';
import * as vault from './vault.js';
import { createGames, GAMES } from './games.js';
import * as friends from './friends.js';
import * as bell from './notify.js';
import * as cloud from './cloud.js';
import { createSync } from './sync.js';
import { createSocial, face, nameOf, seenText } from './social.js';
import { shower, setStill, isStill, repaint } from './fx.js';
import { LEVELS, TOPICS, CARDS, PAIRS, MATCH, CLASH, METER, DODGES, ASKS, AM_I, STICKERS, EMOJI, THEMES, EFFECTS, LINES, fill } from './decks.js';

function setTheme(t) {
  if (!Object.hasOwn(THEMES, t)) t = 'latex';
  const root = document.documentElement;
  root.dataset.theme = t;
  root.dataset.mode = THEMES[t].light ? 'light' : 'dark';
  $('meta[name=theme-color]').content = THEMES[t].bar;
  repaint();
  if (!R || R.cloud || R.o.theme === t) return;
  // Your look is yours: it stays for this room and never changes theirs.
  R.o.theme = t;
  sessionStorage.setItem(SESSION, JSON.stringify({ ...R.o, fresh: false }));
  if (friends.find(R.o.room)) friends.save(R.o, R.peer.name);
}
function pickTheme() {
  const list = h('div.looks', {}, Object.entries(THEMES).map(([k, t]) => h('button', { 'data-theme': k, 'data-mode': t.light ? 'light' : 'dark', 'aria-pressed': String(k === theme()), onclick: (e) => {
    setTheme(k);
    if (cloud.me) localStorage.setItem('dark.look2', k);
    for (const b of list.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
  } }, h(`span.art.${t.hero}`), h('b', {}, t.name))));
  sheet(h('h2', {}, 'Pick a look'), h('p.dim', {}, 'Only changes your screen.'), list, closeBtn('Done'));
}
const theme = () => document.documentElement.dataset.theme;
const hero = (props = {}) => h('div.hero', { 'aria-hidden': 'true', ...props });

// Chrome on Android hands us its own install prompt; everyone else gets the two taps explained.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
let installer = null;
const asApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const hideInstall = () => document.querySelectorAll('.install').forEach((b) => { b.hidden = true; });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; });
addEventListener('appinstalled', () => { installer = null; hideInstall(); toast('Installed. Look for The Dark on your home screen.'); });
async function getApp() {
  if (installer) { const i = installer; installer = null; i.prompt(); return void await i.userChoice; }
  const android = /Android/.test(navigator.userAgent);
  const steps = IOS ? ['Open this page in Safari.', 'Tap the Share button (a square with an arrow). If you do not see it, tap the three dots first.', 'Scroll down, tap “Add to Home Screen”, then Add.', 'Open The Dark from its new icon and log in once more. The app keeps its own login.', 'Turn on notifications inside the app.'] : android ? ['Open this page in Chrome.', 'Tap the three dots at the top right.', 'Tap “Add to Home screen” or “Install app”.'] : ['Open this page on your phone, in Chrome or Safari.', 'Tap Download the app there.', 'On this computer: use the install icon at the right of the address bar.'];
  sheet(h('img.appicon', { src: 'img/icon-192.png', alt: '' }), h('h2', {}, IOS ? 'Get the app on your iPhone' : 'Download the app'), h('ol', {}, steps.map((x) => h('li', {}, x))), h('p.small.dim', {}, 'It opens full screen from its own icon. No app store needed, and it updates by itself.'), closeBtn('Got it'));
}
const installBtn = () => (asApp ? null : h('button.install', { onclick: () => { if (modal.open) dismiss(); getApp(); } }, icon('get'), 'Download the app'));

const themeBtn = () => h('button.plain', { onclick: pickTheme }, 'Change the look');

const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
const roomUrl = (r) => `${location.href.split('#')[0]}#r=${pack({ r: r.room, n: r.host, i: r.intro || '', t: r.theme })}`;
function readInvite() {
  try {
    const o = unpack(location.hash.slice(3));
    if (!/^[a-z0-9]{8,32}$/.test(o.r)) return null;
    return { room: o.r, host: str(o.n, 30) || 'Someone', intro: str(o.i, 200), theme: Object.hasOwn(THEMES, o.t) ? o.t : 'latex' };
  } catch { return null; }
}
async function share(url) {
  try {
    if (navigator.share) await navigator.share({ url });
    else { await navigator.clipboard.writeText(url); toast('Link copied'); }
  } catch (e) { if (e.name !== 'AbortError') toast('Press and hold the link to copy it'); }
}

// ---------- gates ----------
const app = $('#app');
const adultCheck = () => h('label.check', {}, h('input', { type: 'checkbox', required: true, name: 'adult' }), 'I am 18 or older');
const pinField = (props = {}) => h('label', {}, 'PIN', h('input', { name: 'pin', required: true, minLength: 4, maxLength: 40, autocomplete: 'off', autocapitalize: 'none', spellcheck: false, ...props }));
const nameField = (value = '') => h('label', {}, 'Your name', h('input', { name: 'name', required: true, maxLength: 30, autocomplete: 'off', value }));

// Holding the big picture opens the studio: an installed app has no address bar to type #studio into.
function holdForStudio() {
  let hold;
  const letGo = () => clearTimeout(hold);
  return { onpointerdown: () => { letGo(); hold = setTimeout(() => { location.hash = 'studio'; }, 1800); }, onpointerup: letGo, onpointerleave: letGo, onpointercancel: letGo, oncontextmenu: (e) => e.preventDefault() };
}
const clearHash = () => history.replaceState(null, '', location.pathname + location.search);

function home() {
  setTheme(theme());
  const mine = friends.all();
  const secret = holdForStudio();
  app.replaceChildren(h('div.gate', {}, hero(secret),
    h('h1', {}, 'A secret room for two.'),
    h('p.dim', {}, 'Open a room, send the link, keep the PIN between you. Chats are never saved.'),
    savedRooms('Your people'),
    mine.length ? h('h2', {}, 'Or open a new room') : null,
    h('form.sheet', { onsubmit: (e) => {
      const f = formData(e);
      enter({ role: 'host', room: rid(16), host: f.name, name: f.name, pin: f.pin, intro: f.intro, theme: theme(), fresh: true });
    } },
      nameField(), pinField({ placeholder: '4 characters or more' }),
      h('label', {}, 'A teasing first line (optional)', h('input', { name: 'intro', maxLength: 200, placeholder: 'I dare you to be honest.' })),
      adultCheck(), h('button.primary.wide', {}, 'Open my room')),
    h('div.foot', {}, themeBtn(), h('button.plain', { onclick: () => { clearHash(); route(); } }, cloud.me ? 'Back to my chats' : 'Log in or sign up')), installBtn()));
}

const savedRooms = (title) => { const mine = friends.all(); return mine.length ? h('div.sheet.friends', {}, h('h2', {}, title), mine.map((f) => h('div.item', {}, h('b', {}, f.friend), h('button.primary', { 'aria-label': `Open chat with ${f.friend}`, onclick: () => enter(friends.entry(f)) }, 'Open chat'), h('button.plain.ic', { 'aria-label': `Unfriend ${f.friend}`, title: 'Unfriend', onclick: () => forgetFriend(f, () => route()) }, icon('bin'))))) : null; };

const forgetFriend = (f, then) => confirmBox(`Unfriend ${f.friend}?`, 'They come off your list on this phone. You would need the link and PIN to come back.', 'Unfriend', () => { friends.remove(f.room); toast('Removed'); then?.(); });

function gate(inv, error, name = '') {
  setTheme(inv.theme);
  app.replaceChildren(h('div.gate', {}, hero(),
    h('h1', {}, `You're invited to ${inv.host}'s secret slambook.`),
    inv.intro && h('p.quote', {}, `“${inv.intro}”`),
    h('form.sheet', { onsubmit: (e) => { const f = formData(e); enter({ ...inv, role: 'guest', name: f.name, pin: f.pin, theme: theme() }); } },
      error && h('p.err', {}, error), nameField(name), pinField({ placeholder: `Ask ${inv.host} nicely` }), adultCheck(),
      h('button.primary.wide', {}, 'Let me in')),
    h('div.foot', {}, themeBtn(), h('button.plain', { onclick: () => { clearHash(); home(); } }, 'Start my own room'))));
}

// ---------- room ----------
const TTL = { m5: ['5 minutes', 3e5], h1: ['1 hour', 36e5], h24: ['24 hours', 864e5], d7: ['7 days', 6048e5], once: ['After viewing', 0], keep: ['When we leave', 0] };
const ttlName = (k) => (k === 'keep' && R.cloud ? 'Off' : TTL[k][0]);
const MAX_FILE = 30 * 1024 * 1024, MAX_SAVED = 15 * 1024 * 1024; // the free database has limited room
const SESSION = 'slam.room';
let R = null; // the open room; lives in memory only

const customQs = (list) => (Array.isArray(list) ? list : []).slice(0, 30).map((q) => str(q, 200)).filter(Boolean);

function enter(o) {
  // Room name and PIN survive a refresh in this tab. Chats and answers do not.
  const { keys, person } = o;
  o.cid ||= rid(20);
  if (!keys) sessionStorage.setItem(SESSION, JSON.stringify({ ...o, fresh: false }));
  R = {
    o, cloud: keys && new cloud.Room(keys), person, loading: !!keys, tab: 'chat', level: 1, block: [], ttl: keys ? 'keep' : 'h1', reply: null, unread: 0,
    peer: { name: person ? nameOf(person) : o.role === 'guest' ? o.host : 'Your guest', level: null, block: [] },
    msgs: new Map(), nodes: new Map(), seen: new Set(), inbound: new Map(), out: new Map(), dels: new Set(), burn: false,
    edits: new Map(), tot: null, score: [0, 0], live: false, typingAt: 0,
  };
  setTheme(o.theme);
  buildRoom();
  R.link = new (R.cloud ? Wire : Link)({
    keys, role: o.role, room: o.room, pin: o.pin, cid: o.cid,
    on: {
      status: (s) => { R.live = s === 'live'; R.state = s; drawHead(); drawPlay(); },
      ready: ({ newPeer }) => {
        if (R.cloud) { R.sync.pull(); if (LIVE[R.game]) send({ t: 'at', g: R.game }); return; }
        if (!R.met) { R.met = true; bell.notify('Someone is here for you'); }
        if (newPeer) { R.out.clear(); R.dels.clear(); R.edits.clear(); R.burn = false; R.tot = null; R.games.forget(); R.slam.forget(); }
        hello(); R.games.sync(); R.slam.sync();
        if (R.burn) { R.burn = false; send({ t: 'burn' }); }
        for (const id of R.dels) send({ t: 'del', id });
        R.dels.clear();
        for (const m of R.out.values()) m.sending = false;
        pump();
        for (const [id, text] of R.edits) send({ t: 'edit', id, text });
        R.edits.clear();
      },
      data: (m) => { try { receive(m); } catch (e) { console.warn('ignored a bad message', e); } },
      reject: (why) => {
        const name = R.o.name, inv = R.o;
        closeRoom();
        gate(inv, { badpin: 'Wrong PIN. Try again.', locked: 'Too many wrong PINs. Wait a minute.', full: 'This room already has two people in it.' }[why], name);
      },
    },
  });
  if (o.role === 'host') { R.slam.custom(customQs(o.questions)); if (o.answers) R.slam.prefill(o.answers); }
  R.link.start();
  if (R.cloud) startSync();
  R.sweep = setInterval(sweep, 1000);
  if (o.role === 'host' && o.fresh) invite();
}

const send = (m) => R.link.send(m);
const draftKey = () => `dark.draft.${R.o.room}`;
// Sends something that should be saved. Tells the other phone to look, directly if it can.
function keepIt(id, data, ttl = null, loud = false) {
  const room = R;
  return room.sync.do(id, async () => { await room.cloud.put(`${id}:${room.cloud.who}`, data, ttl); told(room, loud); if (id.startsWith('seal:')) room.sync.pull(); });
}
function told(room, loud) {
  const there = room.link.send({ t: 'poke' });
  // Someone whose page is only open in the background still needs a buzz.
  if (loud && (!there || room.link.away)) cloud.ring(room.person.username);
}
function openPerson(person, unread) {
  if (R?.person?.username === person.username) return;
  closeRoom();
  social.closeView();
  cloud.pairWith(person).then((keys) => {
    if (location.hash.toLowerCase() !== `#@${person.username}`) return;
    enter({ role: keys.who === 'h' ? 'host' : 'guest', room: keys.room, pin: keys.pin, cid: keys.cid, host: nameOf(person), name: cloud.me.name, theme: theme(), keys, person });
  }).catch(() => toast('This chat could not be opened'));
}
function startSync() {
  const room = R;
  room.sync = createSync(room.cloud, {
    live: () => room.live,
    rows: (rows, first) => { if (R === room) fromCloud(rows, first); },
    state: (ok, e) => { if (R !== room || room.synced === ok) return; room.synced = ok; drawHead(); if (e && e.kind !== 'offline') toast(cloud.says(e)); },
    failed: (key, e) => { if (e.kind !== 'gone') toast(e.kind === 'full' ? cloud.says(e) : 'That could not be saved'); if (R === room && key.startsWith('m:')) { const m = R.msgs.get(key.slice(2)); if (m) { m.failed = true; drawMsg(m.id); } } },
  });
}
const ORDER = (r) => (r.id.startsWith('p:') ? 0 : r.id.startsWith('m:') ? 1 : /^(tot:|round[:.])/.test(r.id) ? 2 : r.mine ? 3 : 4);
// Rows from the database: everything on opening, then only what changed.
function fromCloud(rows, first) {
  const list = first ? [...rows].sort((a, b) => ORDER(a) - ORDER(b) || (ORDER(a) === 1 ? b.age_s - a.age_s || (a.data?.at || 0) - (b.data?.at || 0) : a.seq - b.seq)) : [...rows].sort((a, b) => ORDER(a) - ORDER(b) || a.seq - b.seq);
  R.loading = first;
  R.top = Math.max(R.top || 0, ...rows.filter((r) => r.id.startsWith('m:') && !r.mine).map((r) => r.seq));
  // Anything written while the history was still loading goes after it.
  const early = first ? [...R.msgs.values()] : [];
  if (first) { R.ui.log.replaceChildren(); R.nodes.clear(); R.msgs.clear(); }
  for (const r of list) try { fromRow(r); } catch (e) { console.warn('ignored a bad row', e); }
  for (const m of early) {
    const saved = R.msgs.get(m.id);
    if (saved) Object.assign(m, { seq: saved.seq, acked: true, theirReact: saved.theirReact });
    if (R.dels.has(m.id)) continue;
    R.msgs.set(m.id, m); drawMsg(m.id);
  }
  R.loading = false;
  if (!first) { seen(); return; }
  R.ready = true;
  emptyNote(); drawHead(); R.slam.draw(); drawPlay(); layout(); seedStats();
  R.ui.log.scrollTop = 1e9;
  const mine = Math.max(0, ...[...R.msgs.values()].filter((m) => m.me).map((m) => m.seq || 0)), from = Math.max(mine, cloud.readUpTo(R.o.room));
  if (!chatVisible()) setUnread([...R.msgs.values()].filter((m) => !m.me && m.seq > from).length); else seen();
  R.cloud.forgetFiles((id) => !R.msgs.has(id)).catch(() => {});
}
function fromRow(r) {
  const [kind, id] = r.id.split(':'), { data, mine } = r, m = R.msgs.get(id);
  switch (kind) {
    case 'm': {
      if (r.body === null) { if (m) { remove(id); if (m.blob || m.mime) R.cloud.forgetFiles((x) => x === id).catch(() => {}); } return; }
      if (!data || data.id !== id || R.dels.has(id)) return;
      if (m) {
        m.seq = r.seq; m.acked = true;
        if (m.kind === 'event' && !mine && data.type !== m.type) { m.type = str(data.type, 20); m.text = str(data.text, 80); }
        else if (typeof data.text === 'string' && data.text !== m.text && !(mine && R.sync.pending())) { m.text = str(data.text); m.edited = true; drawTable(); }
        if (!m.bar) drawMsg(id);
        return;
      }
      const x = clean(data);
      if (!x) return;
      if (x.kind === 'event' && !x.type) return; // from an older version, such as a call
      Object.assign(x, { me: mine, seq: r.seq, acked: true, edited: !!data.edited, at: Date.now() - r.age_s * 1000 });
      if (r.left_s != null) x.dies = Date.now() + r.left_s * 1000;
      if (x.kind === 'file') { Object.assign(x, { mime: data.mime, size: data.size, scratch: data.scratch === true, from: r.who }); }
      return add(x);
    }
    case 'r': if (m) { const e = str(data?.e, 16); if (mine) { if (R.sync.pending()) return; m.react = e; } else { const news = e && e !== m.theirReact && !R.loading; m.theirReact = e; if (news) { bell.notify('You have a new reaction'); if (['🔥', '😈'].includes(e)) shower(); } } drawMsg(id); } return;
    case 'yes': if (m?.kind === 'cute' && data && !m.yes) { m.yes = true; drawMsg(id); if (!R.loading && !mine) { shower(); toast('They said yes. Of course they did.'); } } return;
    case 'p': if (!data) return; if (mine) { if (R.sync.pending()) return; R.level = lvl(data.level); R.block = (Array.isArray(data.block) ? data.block : []).filter((k) => Object.hasOwn(TOPICS, k)); drawHead(); drawPlay(); } else setPrefs(data); return;
    case 'read': if (!data) return; if (mine) cloud.markRead(R.o.room, +data.seq || 0); else { R.theirRead = Math.max(R.theirRead || 0, +data.seq || 0); drawTicks(); } return;
    case 't': if (data) { if (mine) R.stat = { ...blankStat(), ...data, ...(R.statDirty ? R.stat : {}) }; else R.theirStat = data; } return;
    case 'tot': if (data && !mine && lvl(data.level) <= R.level && data.id !== R.tot?.id) { R.tot = { id: str(data.id, 40), a: str(data.a, 80), b: str(data.b, 80) }; drawPlay(); ping('tot'); } else if (data && mine && !R.tot) R.tot = { ...data }; return;
    case 'seal':
      if (/^s[bp]\./.test(id)) return R.slam.restore(r.id, r.body, data, mine);
      if (id === 't') return totRow(r.id.split(':')[2], r.body, data, mine);
      return R.games.restore(r.id, r.body, data, mine);
    case 'sr': case 'sq': case 'sa': return R.slam.restore(r.id, r.body, data, mine);
    default: R.games.restore(r.id, r.body, data, mine);
  }
}
function totRow(id, body, data, mine) {
  const g = R.tot;
  if (!g || g.id !== id || body === null) return;
  if (mine) { if (data) g.mine ??= data.c; } else { g.voted = true; if (data && g.theirs == null) totDone(data.c ? 1 : 0); }
  if (!mine) drawPlay();
}
// Tell them how far you have read, once per new message.
function seen() {
  if (!R?.cloud || !R.ready || !chatVisible()) return;
  const top = R.top || 0;
  if (top <= (R.readPut || 0)) return;
  R.readPut = top;
  if (top <= cloud.readUpTo(R.o.room)) return;
  cloud.markRead(R.o.room, top);
  keepIt('read', { seq: top });
}
const tick = (m) => (m.failed ? 'not sent' : !m.acked ? 'waiting' : !R.cloud ? 'delivered' : m.seq && R.theirRead >= m.seq ? 'seen' : 'sent');
const MARK = { 'not sent': '!', waiting: '…', sent: '✓', delivered: '✓✓', seen: '✓✓' };
const tickEl = (m) => { const t = tick(m); return h(`span.tick${t === 'seen' ? '.seen' : ''}`, { title: t, 'aria-label': t }, MARK[t]); };
function drawTicks() { for (const [id, n] of R.nodes) { const t = n.querySelector('.tick'), m = R.msgs.get(id); if (t && m && t.title !== tick(m)) t.replaceWith(tickEl(m)); } }
function setUnread(n) { R.unread = n; R.ui.badge.textContent = n; R.ui.badge.hidden = !n; }
const secs = (m) => (m.dies ? Math.max(1, Math.round((m.dies - Date.now()) / 1000)) : null);
function saveMsg(m) {
  const room = R, ttl = TTL[m.ttl][1] ? secs(m) : null;
  room.sync.do(`m:${m.id}`, async () => {
    if (!room.msgs.has(m.id)) return;
    if (m.blob && !m.stored) { await room.cloud.putFile(m.id, m.blob, ttl); m.stored = true; if (!room.msgs.has(m.id)) return room.cloud.del(rowsOf(m)); }
    const { id, kind, text, reply, type, level, mime, size, scratch, fx, edited, at } = m;
    m.seq = await room.cloud.put(`m:${id}`, { id, kind, text, ttl: m.ttl, reply, type, level, mime, size, scratch, fx, edited, at }, ttl) || m.seq;
    m.acked = true; m.failed = false; room.out.delete(m.id);
    if (R === room) { drawTicks(); }
    told(room, true);
  });
}
const rowsOf = (m) => [`m:${m.id}`, `r:${m.id}:h`, `r:${m.id}:g`, `yes:${m.id}:h`, `yes:${m.id}:g`, ...Array.from({ length: m.mime ? cloud.pieces(m.size) : 0 }, (_, i) => `f:${m.id}:${i}`)];
async function fetchFile(m) {
  if (m.loadingFile) return;
  const room = R; m.loadingFile = true; m.lost = false; drawMsg(m.id);
  try {
    const b = await room.cloud.getFile(m.id, m.from, m.size, m.mime, m.ttl === 'keep');
    if (R !== room || !R.msgs.has(m.id)) return;
    m.url = URL.createObjectURL(b);
  } catch { m.lost = true; }
  m.loadingFile = false;
  if (R === room && R.msgs.has(m.id)) { const l = R.ui.log, end = l.scrollHeight - l.scrollTop - l.clientHeight < 140; drawMsg(m.id); if (end) l.scrollTop = 1e9; }
}
function hello() {
  send({ t: 'hello', name: R.o.name, level: R.level, block: R.block, qs: R.o.role === 'host' ? (R.o.questions || []) : null });
}

const playLevel = () => (R.peer.level == null ? R.level : Math.min(R.level, R.peer.level));
const blocked = () => new Set([...R.block, ...R.peer.block]);
// At 18+, the mild ones step aside.
const lean = (list) => { const p = playable(list), hot = p.filter((c) => c.level > 2); return hot.length ? hot : p; };
// Names for the cards. A nickname is private, so anything they might read uses the name they chose.
const realName = () => R?.person?.name || R?.peer.name || '';
const myName = () => R?.o.name || '';
const playable = (list) => { const b = blocked(), l = playLevel(); return list.filter((c) => c.level <= l && !(c.topics || []).some((t) => b.has(t))); };

function closeRoom() {
  if (!R) return;
  clearInterval(R.sweep); if (R.cloud) saveStats(true);
  delete document.body.dataset.calm; closeActs();
  R.rec?.stop(true);
  R.games.stop();
  for (const m of R.msgs.values()) if (m.url) URL.revokeObjectURL(m.url);
  R.link.stop(); R.sync?.stop();
  if (modal.open) dismiss();
  sessionStorage.removeItem(SESSION);
  R = null;
}
function leave() {
  confirmBox('Leave the room?', R.live ? 'This wipes the chat and answers on both phones.' : 'This wipes everything here. They are offline, so their copy goes when its timer ends or they close the page.', 'Leave and burn', () => {
    send({ t: 'bye' });
    setTimeout(() => { closeRoom(); clearHash(); home(); }, R.live ? 300 : 0);
  });
}
function invite() {
  const url = roomUrl(R.o);
  sheet(h('h2', {}, 'Send the invite'), h('p', {}, 'Share the link, then tell them the PIN separately.'),
    h('div.linkbox', {}, url), h('p', {}, 'PIN: ', h('b', {}, R.o.pin)),
    h('button.primary.wide', { onclick: () => share(url) }, navigator.share ? 'Share link' : 'Copy link'),
    h('p.small.dim', {}, 'Keep this page open in your browser. The room only exists while it is.'), closeBtn('Go to the room'));
}

function buildRoom() {
  const tab = (id, label) => h(`button.t-${id}`, { role: 'tab', onclick: () => show(id) }, label);
  R.ui = {
    who: h('button.who', { 'aria-label': 'Profile', onclick: profile }),
    play: h('section.pane.scroll', { 'aria-label': 'Play' }),
    chat: h('section.pane.chat', { 'aria-label': 'Chat' }), log: h('div.log'), reply: h('div.replying'),
    badge: h('span.badge', { hidden: true }), dot: h('i.dotnew', { hidden: true }),
    tabs: h('nav.tabs.two', { role: 'tablist' }, tab('chat', 'Chat'), tab('play', 'Play')),
  };
  R.ui.tabs.firstChild.append(R.ui.badge); R.ui.tabs.lastChild.append(R.ui.dot);
  app.replaceChildren(h('div.room', {},
    h('header.head', {}, R.cloud && h('button.plain.backto', { 'aria-label': 'Back to chats', onclick: () => { location.hash = ''; } }, icon('back')), R.ui.who,
      h('button.plain.ic', { 'aria-label': 'Menu', title: 'Menu', onclick: menu }, icon('dots'))),
    R.ui.tabs, h('div.body', {}, R.ui.chat, R.ui.play)));
  buildChat(); buildPlay(); drawHead(); drawPlay(); show('chat');
}
function show(id) {
  R.tab = id;
  for (const p of ['play', 'chat']) {
    R.ui[p].style.display = p === id ? '' : 'none';
    R.ui.tabs.querySelector(`.t-${p}`)?.setAttribute('aria-selected', p === id);
  }
  const pane = R.ui[id]; pane.classList.remove('enter'); void pane.offsetWidth; pane.classList.add('enter');
  if (id === 'play') { R.ui.dot.hidden = true; if (R.game) R.ui.tiles[R.game]?.classList.remove('ping'); }
  if (id === 'chat') document.body.dataset.calm = 1; else delete document.body.dataset.calm;
  if (id === 'chat') { setUnread(0); R.ui.log.scrollTop = 1e9; seen(); }
}
const chatVisible = () => !document.hidden && (R.tab === 'chat' || matchMedia('(min-width:900px)').matches);
function drawHead() {
  if (!R) return;
  const text = R.live ? (R.typingAt > Date.now() ? 'typing...' : R.cloud ? 'in this chat' : 'here with you') : R.cloud ? (R.synced === false ? 'connecting...' : seenText(R.person.seen) || 'away') : R.state === 'offline' ? 'connecting...' : 'not here right now';
  R.ui.who.replaceChildren(R.person ? face(R.person.look) : '', h('span.names', {}, h('b', {}, R.peer.name), h(`span.state.small.dim${R.live ? '.live' : ''}`, {}, text)));
  if (R.ui.typing) R.ui.typing.hidden = !(R.live && R.typingAt > Date.now());
}
function menu() {
  const go = (label, fn, note) => h('button', { onclick: () => { dismiss(); fn(); } }, h('span', {}, label), note && h('small', {}, note));
  sheet(h('div.menu.list', {},
    go('Spice level', boundaries, LEVELS[playLevel()].name), go('Disappearing messages', timers, ttlName(R.ttl)),
    R.cloud && go(`About ${R.peer.name}`, profile), R.o.role === 'host' && !R.cloud && go('Invite link and PIN', invite),
    go('Change the look', pickTheme, THEMES[theme()].name), go(isStill() ? 'Turn the motion on' : 'Calm the motion', () => setStill(!isStill())),
    bellBtn(), installBtn(),
    !R.cloud && friends.all().length ? go('My people', () => { const l = () => { closeRoom(); clearHash(); home(); }; if (R.msgs.size) confirmBox('Close this chat?', 'Your copy of the messages goes. Theirs stays until the timers end.', 'Close it', l); else l(); }) : null,
    go('Burn the chat on both phones', askBurn), R.cloud && go(`Unfriend ${R.peer.name}`, () => social.unfriend(R.person)), R.cloud ? go('Block or report', () => social.more(R.person)) : friends.find(R.o.room) && go(`Unfriend ${R.peer.name}`, () => forgetFriend(friends.find(R.o.room), () => { closeRoom(); clearHash(); home(); })), !R.cloud && go('Leave room', leave)),
  h('p.small.dim', {}, 'Timers cannot stop a screenshot.'), closeBtn());
}
function timers() {
  sheet(h('h2', {}, 'Disappearing messages'), h('p.dim', {}, 'For what you send from now on.'), h('div.levels', {}, Object.keys(TTL).sort((a, b) => (b === 'keep') - (a === 'keep')).map((k) => h('button', { className: k === R.ttl ? 'on' : '', 'aria-pressed': String(k === R.ttl), 'data-ttl': k, onclick: () => { R.ttl = k; dismiss(); hint(); } }, ttlName(k)))), closeBtn('Cancel'));
}
const hint = () => { R.ui.input.placeholder = R.ttl === (R.cloud ? 'keep' : 'h1') ? 'Message' : R.ttl === 'once' ? 'Message (view once)' : R.ttl === 'keep' ? 'Message (kept)' : `Message (gone in ${ttlName(R.ttl)})`; };
// ---------- profile and friends ----------
function profile() {
  if (R.cloud) return about();
  const kept = friends.find(R.o.room), who = R.peer.name;
  sheet(h('h2', {}, who), h('p.dim', {}, R.live ? 'Here with you' : 'Not here right now'),
    h('div.menu', {},
      kept ? null : h('button.primary', { disabled: !R.met, onclick: () => { dismiss(); befriend(); } }, 'Add as friend'),
      bellBtn(), h('button', { onclick: () => { dismiss(); boundaries(); } }, 'Spice level'),
      kept && h('button', { onclick: () => forgetFriend(kept) }, 'Unfriend')),
    h('p.small.dim', {}, kept ? 'Saved on this phone until you clear the browser data. No link needed: just open The Dark.' : 'Saves this room and its PIN on both phones, if they agree. No more daily links. Messages are still never saved.'), closeBtn());
}
function keep() {
  if (!friends.save(R.o, R.peer.name)) { toast('This browser will not let us save'); return false; }
  navigator.storage?.persist?.().catch(() => {});
  return true;
}
function befriend() { if (keep()) toast(send({ t: 'friend', s: 'ask' }) ? `Saved. Asked ${R.peer.name} to save you too.` : 'Saved on this phone'); }
function onFriend(m) {
  const who = R.peer.name;
  if (m.s === 'yes') return toast(`${who} saved you too`);
  if (m.s !== 'ask') return;
  if (friends.find(R.o.room)) return send({ t: 'friend', s: 'yes' });
  bell.notify('You have a request');
  if (modal.open) return toast(`${who} wants to add you. Tap their name.`);
  sheet(h('h2', {}, `${who} wants to keep you.`), h('p', {}, 'Save each other on your phones and just open The Dark to talk. No link, no PIN. Messages are still never saved.'),
    h('p.small.dim', {}, 'Anyone who can unlock this phone could open the room too.'),
    h('div.menu', {}, h('button.primary', { onclick: () => { dismiss(); if (keep()) { send({ t: 'friend', s: 'yes' }); toast(`${who} is on your list`); } } }, 'Add as friend')), closeBtn('Not now'));
}
const bellState = () => (!bell.supported ? 'Not available' : bell.refused() ? 'Blocked' : bell.allowed() ? 'On' : 'Off');
const bellShow = () => document.querySelectorAll('.bell small').forEach((x) => { x.textContent = bellState(); });
async function bellOn() {
  const ok = await bell.on();
  bellShow();
  if (ok) cloud.registerDevice();
  if (!R && cloud.me && !location.hash) social.chats();
  if (ok) { if (modal.open) dismiss(); toast('Notifications are on'); } else bellSheet();
}
function bellSheet() {
  const phone = IOS || /Android/.test(navigator.userAgent), where = phone ? 'phone' : 'computer';
  const list = (...l) => h('ol', {}, l.map((x) => h('li', {}, x)));
  const body = !bell.supported ? [h('p', {}, IOS ? (asApp ? 'Notifications need iOS 16.4 or newer. Update your iPhone in Settings, General, Software Update.' : 'On iPhone and iPad, add the app to your home screen first and open it from there.') : 'This browser cannot show notifications. Try Chrome, Edge or Firefox.')]
    : bell.refused() && IOS ? [h('p', {}, 'They are blocked. Open Settings, Notifications, The Dark, and turn on Allow Notifications. Then reopen the app.')]
    : bell.refused() ? [h('p', {}, 'Your browser is blocking them for this page. To allow them:'), phone ? list('Tap the icon to the left of the address at the top.', 'Tap Permissions, then Notifications.', 'Allow them, then reload this page.') : list('Click the icon to the left of the address at the top.', 'Set Notifications to Allow.', 'Reload this page.')]
      : bell.allowed() ? [h('p', {}, `On for this ${where}. It only says you have a new message, never who or what.`), h('div.menu', {}, h('button.primary', { onclick: async () => { await bell.test(); toast('Sent. It should show on your screen now.'); } }, 'Show me a test'),
        h('button', { onclick: async () => { await bell.off(); bellShow(); dismiss(); toast(`Notifications are off on this ${where}`); if (!R && cloud.me && !location.hash) social.chats(); } }, 'Turn off')),
      h('p.small.dim', {}, phone ? 'Nothing shows? Check that your phone settings allow notifications for Chrome or The Dark.' : 'Nothing shows? Check that your computer allows notifications from this browser, and that Do Not Disturb or Focus is off. The browser has to be running.')]
        : [h('p', {}, `Get a short “You have a new message” on this ${where}, also when this page is closed.`), h('button.primary.wide', { onclick: bellOn }, 'Turn on')];
  sheet(h('h2', {}, 'Notifications'), body, closeBtn());
}
const bellBtn = () => h('button.bell', { onclick: () => { if (modal.open) dismiss(); bellSheet(); } }, h('span', {}, 'Notifications'), h('small', {}, bellState()));
 
// ---------- the two of you, in numbers ----------
// Each phone counts its own half and saves it, encrypted like everything else.
const blankStat = () => ({ n: 0, words: 0, photos: 0, voice: 0, stickers: 0, plays: 0, together: 0, days: [], hours: Array(24).fill(0), since: 0 });
const dayNo = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / 864e5);
function count(m, st = R.stat) {
  if (m.kind === 'sys') return;
  st.last = Math.max(st.last || 0, m.at);
  st.ids = [...(st.ids || []), m.id].slice(-60);
  if (m.kind === 'event') { st.plays++; } else {
    st.n++; st.words += m.kind === 'text' ? m.text.split(/\s+/).length : 0; st.hours[new Date(m.at).getHours()]++;
    if (m.kind === 'sticker') st.stickers++; if (m.mime?.startsWith('audio')) st.voice++; else if (m.mime) st.photos++;
  }
  const d = dayNo(m.at); if (!st.days.includes(d)) st.days = [...st.days, d].sort((a, b) => a - b).slice(-400);
  st.since = Math.min(st.since || m.at, m.at);
}
// Counts whatever was not counted yet: everything the first time, later what a sudden close left out.
function seedStats() {
  R.stat ||= blankStat();
  // The phone's clock and the server's differ a little, so near the edge the ids decide.
  const from = (Math.trunc(+R.stat.last) || 0) - 6e4, done = new Set(R.stat.ids);
  for (const m of [...R.msgs.values()].filter((x) => x.me && x.at > from && !done.has(x.id))) { count(m); R.statDirty = true; }
}
function saveStats(now) {
  if (!R.statDirty || !R.ready || (!now && Date.now() - (R.statAt || 0) < 45000)) return;
  R.statAt = Date.now(); R.statDirty = false;
  const room = R, data = { ...R.stat };
  room.sync.do('t', () => room.cloud.put(`t:${room.cloud.who}`, data));
}
const span = (s) => (s < 60 ? `${Math.round(s)} sec` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`);
function about() {
  const p = R.person, a = R.stat || blankStat(), b = { ...blankStat(), ...(R.theirStat || {}) }, num = (v) => Math.max(0, Math.trunc(+v) || 0), sum = (k) => num(a[k]) + num(b[k]);
  // They may not have opened the chat since counting began, so never show fewer than are on screen.
  const seenN = [...R.msgs.values()].filter((m) => !m.me && !['sys', 'event'].includes(m.kind)).length, mine = num(a.n), theirs = Math.max(num(b.n), seenN), all = mine + theirs;
  const onScreen = (me) => [...R.msgs.values()].filter((m) => m.me === me && !['sys', 'event'].includes(m.kind)).map((m) => dayNo(m.at)), theirDays = new Set([...(Array.isArray(b.days) ? b.days : []), ...onScreen(false)]);
  const days = new Set((a.days || []).filter((d) => theirDays.has(d))), today = dayNo();
  let streak = 0; for (let d = days.has(today) ? today : today - 1; days.has(d); d--) streak++;
  const talk = [...R.msgs.values()].filter((m) => !['sys', 'event'].includes(m.kind)), gaps = { me: [], them: [] }, first = { me: 0, them: 0 };
  talk.forEach((m, i) => { const q = talk[i - 1], g = q ? m.at - q.at : 1e12; if (g > 6 * 36e5) first[m.me ? 'me' : 'them']++; else if (q.me !== m.me) gaps[m.me ? 'me' : 'them'].push(g); });
  const mid = (l) => { l.sort((x, y) => x - y); return l.length ? span(l[Math.floor(l.length / 2)] / 1000) : null; };
  const hours = (a.hours || []).map((v, i) => num(v) + num(b.hours?.[i])), top = Math.max(...hours), hour = top ? new Date(2024, 0, 1, hours.indexOf(top)).toLocaleTimeString([], { hour: 'numeric' }) : null;
  const book = R.slam.counts(), since = Math.min(a.since || Infinity, num(b.since) || Infinity), together = Math.max(num(a.together), num(b.together));
  const box = (v, k) => v != null && h('div', {}, h('b', {}, String(v)), h('span', {}, k)), us = all ? Math.round(mine / all * 100) : 50, nm = nameOf(p);
  sheet(h('div.card', {}, face(p.look, true), h('h2', {}, nm), h('p.dim', {}, `@${p.username} · ${R.live ? 'in this chat' : seenText(p.seen) || 'away'}`), p.bio && h('p', {}, p.bio),
    h('div.chips.center', {}, h('button', { onclick: () => { dismiss(); social.connect(p); } }, `Your ${str(p.mine.as, 30) || 'Friend'} · change`), p.note.as && h('span.bond', {}, `Calls you: ${str(p.note.as, 30)}`))),
  h('h3', {}, 'The two of you'), all ? h('div', {}, h('div.share', { role: 'img', 'aria-label': `You ${us}%, ${nm} ${100 - us}%` }, h('i', { className: `w${Math.round(us / 5) * 5}` })), h('div.ends', {}, h('span', {}, `You ${mine}`), h('span', {}, `${nm} ${theirs}`))) : h('p.dim', {}, 'Say something first. The numbers follow.'),
  h('div.stats', {}, box(all, 'messages'), box(days.size || (all ? 1 : 0), days.size > 1 ? 'days talking' : 'day talking'), box(streak, streak === 1 ? 'day in a row' : 'days in a row'), box(span(together), 'here together'), box(sum('plays'), 'games played'),
    box(sum('photos') + sum('voice'), 'photos and voice notes'), box(book.match != null ? `${book.match}%` : `${book.open}/${book.all}`, book.match != null ? 'alike in the slambook' : 'slambook pages open'), box(hour, 'your busiest hour'), box(mid(gaps.them), `${nm} replies in`), box(mid(gaps.me), 'you reply in'),
    first.me + first.them > 1 && box(first.me === first.them ? 'Even' : first.me > first.them ? 'You' : nm, 'texts first more often')),
  h('div.menu', {}, h('button', { onclick: () => social.unfriend(p) }, `Unfriend ${nm}`)),
  Number.isFinite(since) && h('p.small.dim', {}, `Counting since ${new Date(since).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}.`), closeBtn());
}
// ---------- things that happen, shown in the chat ----------
// code: [what they see, what you see, the button, where it goes]
const EVENTS = {
  daily: ['answered the question of the day. Answer it to see theirs.', 'answered the question of the day', 'Answer', 'daily'], 'daily-done': ['answered the question of the day too. Both are open.', 'answered too. Both are open.', 'Read', 'daily'],
  never: ['answered Never have I ever. Have you?', 'answered Never have I ever', 'Answer', 'never'], 'never-done': ['answered Never have I ever too. See who is guilty.', 'answered too. See who is guilty.', 'See', 'never'],
  blank: ['filled in the blank. Fill yours to read it.', 'filled in the blank', 'Fill in', 'blank'], 'blank-done': ['filled in theirs too. Read them side by side.', 'filled in yours too', 'Read', 'blank'],
  guess: ['played Guess my answer. Go and guess what they said.', 'played Guess my answer', 'Play', 'guess'], 'guess-done': ['guessed your answer. See how well they know you.', 'made your guess', 'See', 'guess'],
  match: ['sealed a secret match. Tick yours to see if you agree.', 'sealed a secret match', 'Tick yours', 'match'], 'match-done': ['sealed theirs too. See if you matched.', 'sealed yours too', 'See', 'match'],
  spin: ['spun the bottle. See who it picked.', 'spun the bottle', 'Look', 'spin'], 'spin-in': ['is at Spin the bottle. Join in.', 'went to Spin the bottle', 'Join', 'spin'],
  tot: ['picked in This or that. Your turn.', 'picked in This or that', 'Pick', 'tot'], 'tot-done': ['picked in This or that. See if you match.', 'picked in This or that', 'See', 'tot'], 'tot-in': ['is at This or that. Join in.', 'went to This or that', 'Join', 'tot'],
  owe: ['added something to I owe you.', 'added something to I owe you', 'Look', 'owe'], 'owe-due': ['wants to cash in. Time to pay up.', 'asked to cash in', 'Pay up', 'owe'],
  'owe-done': ['says a debt is paid. Is it?', 'said a debt is paid', 'Check', 'owe'], 'owe-paid': ['agrees. Debt paid.', 'agreed a debt is paid', 'Look', 'owe'],
  slam: ['wrote in the slambook. Answer the page to read it.', 'wrote in the slambook', 'Open', 'slam'], 'slam-done': ['answered a slambook page you wrote. It is open.', 'answered a slambook page. It is open.', 'Read', 'slam'],
  ask: ['asked you something in the slambook.', 'asked something in the slambook', 'Answer', 'asks'], 'ask-done': ['answered your question in the slambook.', 'answered a slambook question', 'Read', 'asks'],
};
export const eventText = (m, me, name) => {
  const e = Object.hasOwn(EVENTS, m.type) ? m.type : null, x = str(m.text, 80);
  if (!e) return '';
  return `${me ? 'You' : name} ${EVENTS[e][me ? 1 : 0]}${x && x[0] !== '#' && /^(slam|owe)/.test(e) ? ` (${x})` : ''}`;
};
const LIVE = { spin: 'spin-in', tot: 'tot-in' };
function event(type, text = '') { if (R?.cloud) return post({ kind: 'event', type, text, ttl: 'keep' }); }
function follow(m) {
  const to = EVENTS[m.type]?.[3];
  if (!to) return;
  document.querySelector('.banner')?.remove();
  show('play');
  if (to === 'slam' || to === 'asks') { openGame('slam'); if (to === 'asks') R.slam.openAsks(); else R.slam.openPage(m.text); } else openGame(to);
}
function boundaries() {
  const draft = { level: R.level, block: new Set(R.block) };
  const levels = h('div.levels', {}, Object.entries(LEVELS).map(([k, l]) => [+k, l]).map(([i, l]) => h('button', { 'aria-pressed': i === draft.level, className: i === draft.level ? 'on' : '', onclick: (e) => {
    draft.level = i;
    [...levels.children].forEach((b) => { b.className = b === e.currentTarget ? 'on' : ''; b.setAttribute('aria-pressed', b === e.currentTarget); });
  } }, l.name, h('small', {}, l.blurb))));
  sheet(h('h2', {}, 'How far do we go?'),
    h('p.dim', {}, R.peer.level == null ? `It goes up once ${R.peer.name} picks a level too. The lower one counts.` : `${R.peer.name} picked ${LEVELS[R.peer.level].name}. The lower of your two choices counts.`), levels,
    h('button.primary.wide', { onclick: () => {
      R.level = draft.level; R.block = [...draft.block];
      if (R.cloud) keepIt('p', { level: R.level, block: R.block }); else send({ t: 'prefs', level: R.level, block: R.block });
      dismiss(); drawHead(); drawPlay(); R.slam.draw(); R.nodes.forEach((_, id) => drawMsg(id));
      toast(`Playing at ${LEVELS[playLevel()].name}`);
    } }, 'Save'), closeBtn('Cancel'),
    // Tucked away on purpose, but always here for whoever needs it.
    h('details.fine', { open: draft.block.size > 0 }, h('summary', {}, 'Fine print'), h('p.small.dim', {}, 'Topics to skip, for both of you:'),
      Object.entries(TOPICS).map(([k, label]) => h('label.check.small', {}, h('input', { type: 'checkbox', checked: draft.block.has(k), onchange: (e) => draft.block[e.target.checked ? 'add' : 'delete'](k) }), label))));
}

// ---------- games ----------
const TICKETS = { truth: 'key', dare: 'dice', flirt: 'devil' };
function drawCard(type) {
  const l = playLevel();
  const mine = (R.o.cards || []).filter((c) => c.type === type).map((c) => ({ ...c, level: lvl(c.level), topics: [] }));
  const all = [...lean(CARDS.filter((c) => c.type === type)), ...playable(mine)];
  if (!all.length) return toast('Nothing left in that deck at these settings');
  // Lean towards the level you both chose, and avoid repeats until the deck runs out.
  R.used ||= new Set();
  let pool = all.filter((c) => !R.used.has(c.text));
  if (!pool.length) { all.forEach((c) => R.used.delete(c.text)); pool = all; }
  const top = pool.filter((c) => c.level === l);
  const c = pick(top.length && Math.random() < 0.75 ? top : pool);
  R.used.add(c.text);
  R.draft = { type, text: fill(c.text, myName()), level: c.level }; // they read it, so it names you
  drawDraft();
  R.ui.draft.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' });
}
// A drawn ticket opens on the table first. Nothing is sent until you say so.
function drawDraft() {
  const d = R.draft;
  for (const b of R.ui.tickets.children) b.classList.toggle('picked', b.dataset.type === d?.type);
  if (!d) return R.ui.draft.replaceChildren();
  const text = h('textarea', { value: d.text, maxLength: 300, rows: 4, 'aria-label': 'Card text, edit it if you like', oninput: () => { d.text = text.value; } });
  R.ui.draft.replaceChildren(h('div.ticket.open', {}, h(`div.art.${TICKETS[d.type]}`), h('div.tag', {}, `${d.type} · ${LEVELS[d.level].name}`), text,
    h('div.row', {},
      h('button.primary', { onclick: (e) => {
        const v = text.value.trim();
        if (!v) return toast('The card is empty');
        const box = e.currentTarget.getBoundingClientRect();
        R.draft = null; drawDraft();
        post({ kind: 'card', text: v, type: d.type, level: d.level });
        shower(box.left + box.width / 2, box.top, 16);
      } }, `Send to ${R.peer.name}`),
      h('button', { onclick: () => drawCard(d.type) }, 'Swap'),
      h('button.plain', { onclick: () => { R.draft = null; drawDraft(); } }, 'Put back')),
    h('p.small.dim', {}, 'Tap the words to rewrite them.')));
}
// Cards in play stay here, not only in the chat.
function drawTable() {
  const cards = [...R.msgs.values()].filter((m) => m.kind === 'card').slice(-4).reverse();
  R.ui.table.replaceChildren(...(cards.length ? [h('h3', {}, 'On the table'), ...cards.map((m) => h('div.ticket', {},
    h(`div.art.${TICKETS[m.type] || 'devil'}`), h('div.tag', {}, `${m.type} · ${m.me ? `you to ${R.peer.name}` : `from ${R.peer.name}`}${m.edited ? ' · edited' : ''}`),
    h('div.txt', {}, tooSpicy(m) ? 'A card above your boundary was hidden.' : m.text),
    h('div.row', {}, m.me
      ? [h('button', { onclick: () => editMsg(m) }, 'Edit'), h('button', { onclick: () => unsend(m) }, 'Unsend')]
      : !tooSpicy(m) && [h('button.primary', { onclick: () => answer(m) }, 'Answer'), h('button', { onclick: () => skip() }, 'Skip')])))] : []));
}
const tooSpicy = (m) => m.kind === 'card' && !m.me && m.level > R.level;
const answer = (m) => { setReply({ text: m.text }); show('chat'); R.ui.input.focus(); };
const skip = () => { post({ kind: 'sys', text: `${R.o.name} skipped a card. No questions asked.` }); toast('Skipped'); };

// Built once; later updates only touch the parts that changed, so half-typed text survives.
function buildPlay() {
  const sealed = h('textarea', { rows: 2, maxLength: 300, placeholder: 'Ask what you keep not asking', 'aria-label': 'Sealed question' });
  Object.assign(R.ui, { deck: h('p.dim'), draft: h('div'), table: h('div.table'), tot: h('div'), ami: h('div.ami'),
    tickets: h('div.draw', {}, Object.entries(TICKETS).map(([t, art]) => h('button', { 'data-type': t, onclick: () => drawCard(t) }, h(`span.art.${art}`), t[0].toUpperCase() + t.slice(1)))) });
  const own = h('input', { maxLength: 120, placeholder: 'Or your own: Am I...', 'aria-label': 'Your own question' });
  const room = R;
  R.games = createGames({ store: R.cloud ? (id, data, ttl) => { if (R === room) keepIt(id, data, ttl, true); } : null, h, me: R.o.role === 'host' ? 'h' : 'g', peerName: () => R.peer.name, realName, myName, live: () => R.live, send: (m) => !!R.link && send(m), post, toast, shower: (...a) => { if (!R?.loading) shower(...a); }, playable, lean, pick, str, rid,
    tell: tellGame, event, talk: (text) => { setReply({ text }); show('chat'); R.ui.input.focus(); }, room: R.o.room, still: isStill });
  R.slam = createSlam({ who: R.cloud ? R.cloud.who : R.o.role === 'host' ? 'h' : 'g', name: () => R?.peer.name || '', loading: () => !!R?.loading, level: playLevel, skips: (c) => (c.topics || []).some((t) => blocked().has(t)), unlock: () => boundaries(), rid, shower: (...a) => { if (!R?.loading) shower(...a); }, tell: event, send: (m) => !!R?.link && send(m),
    store: R.cloud ? (id, data) => { if (R === room) keepIt(id, data, null); } : null, wipe: (id) => room.sync.do(id, async () => { await room.cloud.del([id]); told(room); }),
    talk: (text) => { setReply({ text }); show('chat'); R.ui.input.focus(); }, draft: { load: () => JSON.parse(localStorage.getItem(draftKey())), save: (d) => { if (R?.cloud) try { localStorage.setItem(draftKey(), JSON.stringify(d)); } catch { /* the page still works */ } } } });
  const extra = {
    tot: ['dice', 'This or that', R.ui.tot],
    cute: ['cherry', 'Am I...?', h('div', {}, h('p.dim', {}, 'A fair, unbiased question. The No button may be shy.'), R.ui.ami,
      h('form.row.gap', { onsubmit: (e) => { e.preventDefault(); const v = own.value.trim(); if (v) { own.value = ''; askAmI(v); } } }, h('div.grow', {}, own), h('button.primary', {}, 'Ask')))],
    scan: ['neon', 'Chemistry scanner', h('div', {}, h('p.dim', {}, 'Hold your thumb down. Extremely scientific.'), scanner())],
  };
  // The question of the day, and under it the ones you write yourself.
  const ownQ = h('div', {}, h('h2.more', {}, 'Ask your own'), h('p.dim', {}, 'It lands in the chat, and they have to break the seal to read it.'),
    h('form', { onsubmit: (e) => { e.preventDefault(); const v = sealed.value.trim(); if (v) { post({ kind: 'sealed', text: v }); sealed.value = ''; toast('Sealed and sent'); } } }, sealed,
      h('div.row.gap', {}, h('button.primary', {}, 'Seal and send'), h('button', { type: 'button', onclick: () => { const l = lean(ASKS); sealed.value = fill((pick(l.filter((x) => fill(x.text, myName()) !== sealed.value)) || l[0])?.text || '', myName()); } }, 'Give me an idea'))));
  const all = { ...Object.fromEntries(Object.entries(GAMES).map(([k, [art, name]]) => [k, [art, name, k === 'daily' ? h('div', {}, R.games.box[k], ownQ) : R.games.box[k]]])), ...extra };
  R.ui.tiles = Object.fromEntries(Object.entries(all).map(([k, [art, name]]) => [k, h('button.tile', { onclick: () => openGame(k) }, h(`span.art.${art}`), h('span', {}, name))]));
  R.ui.views = Object.fromEntries(Object.entries(all).map(([k, [, name, body]]) => [k, h('div.game', { hidden: true }, h('button.plain.back', { onclick: () => openGame(null) }, '← All games'), h('h1', {}, name), body)]));
  R.ui.views.slam = h('div.game', { hidden: true }, h('button.plain.back', { onclick: () => openGame(null) }, '← All games'), R.slam.box);
  R.ui.book = h('button.book', { onclick: () => openGame('slam') });
  R.slam.onCover(() => {
    const n = R.slam.counts(), P = (x) => (x === 1 ? '1 page' : `${x} pages`), text = n.fresh ? `${P(n.fresh)} just opened. Read ${R.peer.name}'s answer.` : n.turn ? `${R.peer.name} answered ${P(n.turn)}. Your turn.` : n.wait ? `${P(n.wait)} waiting for ${R.peer.name}` : n.open ? `${n.open} of ${n.all} pages open${n.match != null ? `. ${n.match}% alike.` : ''}` : `${n.all} pages about you two. Answer one to see theirs.`;
    R.ui.book.replaceChildren(h('span.art.key'), h('span.grow', {}, h('b', {}, 'Slambook'), h('small', {}, text)), n.turn + n.fresh ? h('span.badge', {}, String(n.turn + n.fresh)) : '');
  });
  R.slam.draw(true);
  R.ui.lobby = h('div', {}, R.ui.book, h('h2', {}, 'Truth, dare or flirt'), R.ui.deck, R.ui.tickets, R.ui.draft, R.ui.table, h('h2.more', {}, 'More trouble'), h('div.tiles', {}, Object.values(R.ui.tiles)));
  R.ui.play.replaceChildren(R.ui.lobby, ...Object.values(R.ui.views));
}
function openGame(k) {
  R.game = k;
  R.ui.lobby.hidden = !!k;
  for (const [id, v] of Object.entries(R.ui.views)) v.hidden = id !== k;
  R.ui.tiles[k]?.classList.remove('ping');
  if (k === 'slam') R.slam.home();
  R.ui.play.scrollTop = 0;
  if (!R.cloud || k === R.toldGame) return;
  R.toldGame = k;
  send({ t: 'at', g: k });
  // Ask them along once, unless they are already there or were asked a moment ago.
  R.asked ||= {};
  if (LIVE[k] && R.peerGame !== k && Date.now() - (R.asked[k] || 0) > 6e5) { R.asked[k] = Date.now(); event(LIVE[k]); }
}
function ping(k) { if (!R.loading && !(R.tab === 'play' && R.game === k)) { R.ui.tiles[k]?.classList.add('ping'); if (R.tab !== 'play') R.ui.dot.hidden = false; } }
// Something happened in a game they are not looking at: mark its tile and say so.
function tellGame(k, text) {
  if (!R || R.loading) return;
  bell.notify();
  if (R.tab === 'play' && R.game === k) return;
  if (!R.cloud && !R.ui.tiles[k].classList.contains('ping')) toast(text); // with an account the chat says it
  ping(k);
}
const askAmI = (text) => { post({ kind: 'cute', text }); toast('Asked. Now act casual.'); };
function drawPlay() {
  if (!R) return;
  R.ui.ami.replaceChildren(...lean(AM_I).sort((a, b) => b.level - a.level).map((x) => h('button', { onclick: () => askAmI(x.text) }, x.text)));
  R.ui.deck.textContent = `Tap a ticket to open it. Playing at ${LEVELS[playLevel()].name}.`;
  if (R.draft && !R.ui.draft.contains(document.activeElement)) drawDraft();
  drawTable();
  R.ui.tot.replaceChildren(drawTot());
  R.games.draw();
}
function scanner() {
  let t;
  const stop = () => { clearTimeout(t); b.classList.remove('busy'); };
  const go = (e) => {
    if (e.type === 'keydown' && (e.repeat || !['Enter', ' '].includes(e.key))) return;
    stop(); b.classList.add('busy');
    t = setTimeout(() => { stop(); const r = pick(METER); toast(r); shower(); post({ kind: 'sys', text: `Chemistry scan: ${r}` }); }, 2200);
  };
  const b = h('button.scan', { 'aria-label': 'Hold to scan', onpointerdown: go, onpointerup: stop, onpointerleave: stop, onpointercancel: stop, onkeydown: go, onkeyup: stop, oncontextmenu: (e) => e.preventDefault() });
  return b;
}
function drawTot() {
  const g = R.tot;
  const start = () => {
    const all = lean(PAIRS);
    if (!all.length) return toast('Nothing left at these settings');
    const p = pick(all.filter((x) => x.a !== g?.a)) || all[0];
    R.tot = { id: rid(), a: p.a, b: p.b, level: p.level };
    if (R.cloud) keepIt('tot', { id: R.tot.id, a: p.a, b: p.b, level: p.level }); else send({ t: 'tot', id: R.tot.id, a: p.a, b: p.b, level: p.level });
    drawPlay();
  };
  const begin = (label) => h('button.primary', { onclick: start, disabled: !R.live && !R.cloud }, label);
  if (!g) return h('div', {}, h('p.dim', {}, R.live || R.cloud ? 'You both pick in secret, then it shows together.' : `Needs ${R.peer.name} in the room.`), begin('Start a round'));
  const finished = g.mine != null && g.theirs != null;
  return h('div', {},
    h('div.pair', {}, [g.a, g.b].map((x) => fill(x, realName())).map((x, i) => h('button', { className: g.mine === i ? 'on' : '', disabled: g.mine != null, onclick: () => {
      g.mine = i;
      if (R.cloud) { keepIt(`seal:t:${g.id}`, { c: i }, 14 * 86400); event(g.voted ? 'tot-done' : 'tot'); } else { send({ t: 'totvote', id: g.id }); reveal(); }
      drawPlay();
    } }, x))),
    finished
      ? h('div', {}, h('h3', {}, g.line), h('p.dim', {}, `${R.peer.name} picked “${fill([g.a, g.b][g.theirs], myName())}”. Matched ${R.score[0]} of ${R.score[1]}.`), begin('Next round'))
      : h('p.dim', {}, g.mine == null ? (g.voted ? `${R.peer.name} has picked. Your turn.` : 'Pick one.') : `Waiting for ${R.peer.name} to pick...`));
}
function totDone(c) {
  const g = R.tot, same = (g.theirs = c) === g.mine;
  g.line = pick(same ? MATCH : CLASH); R.score[0] += same; R.score[1]++; drawPlay();
}
// Choices are exchanged only after both have voted, so nobody can copy.
function reveal() { const g = R.tot; if (g?.mine != null && g.voted && !g.sent) { g.sent = true; send({ t: 'totshow', id: g.id, c: g.mine }); } }

// ---------- chat ----------
function buildChat() {
  const input = R.ui.input = h('textarea', { rows: 1, maxLength: 2000, placeholder: 'Message', 'aria-label': 'Message', oninput: () => {
    fit();
    if (Date.now() - (R.sentTyping || 0) > 2500) { R.sentTyping = Date.now(); send({ t: 'typing' }); }
  }, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); e.target.form.requestSubmit(); } } });
  const file = h('input', { type: 'file', accept: 'image/*,video/*,audio/*', hidden: true, onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) attach(f); } });
  const mic = R.ui.mic = h('button.plain.ic.mic', { type: 'button', 'aria-label': 'Record a voice note', onclick: record }, icon('mic'));
  const go = h('button.primary.ic.go', { 'aria-label': 'Send', hidden: true }, icon('send'));
  // The box grows with the text; the mic turns into Send as soon as there is something to send.
  const fit = R.ui.fit = () => { const v = !!input.value.trim(); go.hidden = !v; mic.hidden = v; input.classList.toggle('tall', input.value.includes('\n') || input.value.length > 34); };
  R.ui.tray = h('div.tray', { hidden: true });
  R.ui.fx = h('button.fxchip', { type: 'button', hidden: true, 'aria-label': 'Remove effect', onclick: () => setFx('') });
  R.ui.typing = h('div.typing', { hidden: true, 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const smile = R.ui.smile = h('button.plain.ic', { type: 'button', 'aria-label': 'Emojis, stickers and GIFs', 'aria-expanded': 'false', onclick: () => tray(R.ui.tray.hidden ? 'Emoji' : null) }, icon('smile'));
  R.ui.chat.append(R.ui.log, R.ui.typing, h('div.composer', {}, R.ui.reply, R.ui.fx,
    h('form', { onsubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) return; post({ kind: 'text', text: v, ttl: R.ttl, fx: R.fx }); setFx(''); R.sentTyping = 0; input.value = ''; fit(); input.focus(); } },
      file, smile, input, h('button.plain.ic', { type: 'button', 'aria-label': 'Send a photo, GIF, video or audio file', onclick: () => file.click() }, icon('clip')), mic, go), R.ui.tray));
  emptyNote(); hint();
}
function emptyNote() {
  if (R.loading) return;
  if (!R.msgs.size) R.ui.log.replaceChildren(h('div.empty.dim', {}, h('h3', {}, 'Nobody has said anything yet.'), 'Someone has to go first. Steal a line:', h('div.lines', {}, lean(LINES).sort(() => Math.random() - 0.5).slice(0, 3).map((l) => h('button', { onclick: () => useLine(l.text) }, l.text))), h('p.small', {}, 'Tap a message for options. Swipe it to reply.')));
  else R.ui.log.querySelector('.empty')?.remove();
}
// Stickers travel as a name only; both phones already have the pictures.
const stickerEl = (id) => { const x = STICKERS[id]; return h(`div.sticker${x.move ? '.moving' : ''}`, {}, h('img', { src: `img/${x.move && !isStill() ? 'a_' : ''}${x.art}.webp`, alt: x.move ? x.text : '', loading: 'lazy', width: 130, height: 130 }), !x.move && h('span', {}, x.text)); };
function tray(tab) {
  const t = R.ui.tray;
  t.hidden = !tab;
  R.ui.smile.setAttribute('aria-expanded', String(!!tab));
  if (!tab) return t.replaceChildren();
  const pack = (move) => h('div.pack', {}, Object.entries(STICKERS).filter(([, x]) => !!x.move === move && !x.old).map(([id, x]) => h('button', { type: 'button', 'aria-label': x.text, onclick: () => {
    post({ kind: 'sticker', text: id, ttl: R.ttl === 'once' ? 'h1' : R.ttl }); tray(null);
  } }, stickerEl(id))));
  const emoji = () => h('div.emojis', {}, EMOJI.map((e) => h('button', { type: 'button', onclick: () => {
    const i = R.ui.input; i.setRangeText(e, i.selectionStart, i.selectionEnd, 'end'); R.ui.fit();
  } }, e)));
  const effects = () => h('div.levels', {}, Object.entries(EFFECTS).map(([k, [n, about]]) => h('button', { type: 'button', className: (R.fx || '') === k ? 'on' : '', onclick: () => { setFx(k); tray(null); R.ui.input.focus(); } }, n, h('small', {}, about))));
  const lines = () => h('div.levels', {}, lean(LINES).reverse().map((l) => h('button', { type: 'button', onclick: () => useLine(l.text) }, l.text)));
  t.replaceChildren(h('div.row', {}, ['Emoji', 'Stickers', 'GIFs', 'Effects', 'Lines'].map((n) => h('button', { type: 'button', className: n === tab ? 'on' : '', 'aria-pressed': String(n === tab), onclick: () => tray(n) }, n))),
    h('div.shelf', {}, tab === 'Emoji' ? emoji() : tab === 'Effects' ? effects() : tab === 'Lines' ? lines() : pack(tab === 'GIFs'), tab === 'GIFs' && h('p.small.dim', {}, 'To send your own GIF, use 📎.')));
}
const label = (m) => (m.kind === 'event' ? eventText(m, m.me, R.peer.name) : m.kind === 'sticker' ? `Sticker: ${STICKERS[m.text].text}` : m.text || 'your file');
function setFx(k) {
  R.fx = k;
  R.ui.fx.hidden = !k;
  R.ui.fx.textContent = k ? `${EFFECTS[k][0]} ✕` : '';
}
function useLine(text) { tray(null); R.ui.input.value = text; R.ui.fit(); R.ui.input.focus(); }
function setReply(r) {
  R.reply = r;
  R.ui.reply.replaceChildren(...(r ? [h('div.ref', {}, r.text), h('button.plain', { type: 'button', 'aria-label': 'Cancel reply', onclick: () => setReply(null) }, '✕')] : []));
}
const askBurn = () => confirmBox('Burn the whole chat?', 'Every message, photo and voice note is wiped on both phones.', 'Burn it', () => {
  if (R.cloud) { const room = R; room.sync.drop((k) => /^(m|r|yes):/.test(k)); room.sync.do('burn', async () => { await room.cloud.del(null); told(room); }); toast('Gone.'); } else if (!send({ t: 'burn' })) { R.burn = true; toast('Burned here. Theirs burns when they are back.'); } else toast('Gone.');
  burn();
});
function burn() { R.out.clear(); R.inbound.clear(); [...R.msgs.keys()].forEach(remove); setReply(null); }

function post(m, blob) {
  const msg = { id: rid(), ttl: m.ttl || (R.cloud ? 'keep' : 'h1'), reply: R.reply?.text, ...m, me: true, at: Date.now() };
  if (blob) { msg.blob = blob; msg.mime = blob.type; msg.size = blob.size; msg.url = URL.createObjectURL(blob); }
  setReply(null);
  R.out.set(msg.id, msg);
  add(msg);
  if (R.cloud) { if (R.stat) { count(msg); R.statDirty = true; } saveMsg(msg); } else pump();
  return msg;
}
// Sends queued messages in order. Anything not acknowledged goes again after a reconnect.
async function pump() {
  const room = R;
  if (room.pumping) { room.again = true; return; }
  room.pumping = true;
  do {
    room.again = false;
    for (const m of [...room.out.values()]) {
      if (R !== room || !room.live) break;
      if (m.sending || !room.out.has(m.id)) continue;
      m.sending = true;
      const { id, kind, text, ttl, reply, type, level, mime, size, scratch, fx } = m;
      send({ t: 'msg', m: JSON.stringify({ id, kind, text, ttl, reply, type, level, mime, size, scratch, fx }) });
      if (m.blob && !(await room.link.sendFile(id, m.blob))) { m.sending = false; if (room.live) room.again = true; }
    }
  } while (R === room && room.again && room.live);
  room.pumping = false;
}

function add(m) {
  if (TTL[m.ttl][1] && !m.dies) m.dies = Date.now() + TTL[m.ttl][1];
  const near = R.ui.log.scrollHeight - R.ui.log.scrollTop - R.ui.log.clientHeight < 140;
  R.msgs.set(m.id, m);
  emptyNote();
  drawMsg(m.id);
  if (R.loading) return;
  layout();
  R.nodes.get(m.id).classList.add('new');
  if (!m.me && R.typingAt) { R.typingAt = 0; drawHead(); }
  if (m.fx === 'shout' && !m.me) navigator.vibrate?.([60, 40, 60]);
  if (m.kind === 'card') drawTable();
  if (m.me || near) R.ui.log.scrollTop = 1e9;
  if (m.me) return;
  if (document.hidden) bell.notify();
  if (!chatVisible()) setUnread(R.unread + 1);
  // Shown at the top too, unless they are already looking at that very game.
  const to = m.kind === 'event' && EVENTS[m.type]?.[3];
  if (to) { if (!((R.tab === 'play' || innerWidth >= 900) && R.game === (to === 'asks' ? 'slam' : to))) banner(eventText(m, false, R.peer.name), () => follow(m), EVENTS[m.type][2]); } else if (!chatVisible() && !['sys', 'event'].includes(m.kind)) {
    banner(`${R.peer.name}: ${social.preview(m)}`, () => show('chat'), 'Reply');
  }
}
function remove(id) {
  const m = R.msgs.get(id);
  if (!m) return;
  if (m.url) URL.revokeObjectURL(m.url);
  if (R.viewing === id) { R.viewing = null; dismiss(); }
  R.out.delete(id); R.edits.delete(id); const card = m.kind === 'card'; R.msgs.delete(id); if (card) drawTable(); R.nodes.get(id)?.remove(); R.nodes.delete(id);
  emptyNote(); if (!R.loading) layout();
}
const editable = (m) => m.me && ['text', 'card', 'sealed'].includes(m.kind) && m.ttl !== 'once';
function editMsg(m) {
  const t = h('textarea', { value: m.text, maxLength: m.kind === 'text' ? 2000 : 300, 'aria-label': 'Edit message' });
  sheet(h('h2', {}, 'Edit'), t, h('div.row', {}, h('button.primary', { onclick: () => {
    const v = t.value.trim();
    if (!R.msgs.has(m.id)) { dismiss(); return toast('That one already disappeared'); }
    if (!v) return toast('Write something, or unsend it');
    dismiss();
    if (v === m.text) return;
    m.text = v; m.edited = true;
    if (R.cloud) saveMsg(m); else if (!send({ t: 'edit', id: m.id, text: v })) R.edits.set(m.id, v);
    drawMsg(m.id); drawTable();
  } }, 'Save'), h('button', { onclick: () => dismiss() }, 'Cancel')));
  t.focus();
}
function unsend(m) { removeBoth(m.id); toast(R.live || R.cloud ? 'Unsent' : 'Unsent here. Theirs goes when they are back.'); }
function removeBoth(id) {
  const m = R.msgs.get(id);
  remove(id);
  if (R.cloud) {
    const room = R; if (!m) return;
    R.dels.add(id); R.sync.drop((k) => k.endsWith(`:${id}`));
    return void room.sync.do(`del:${id}`, async () => { await room.cloud.del(rowsOf(m)); if (m.mime) room.cloud.forgetFiles((x) => x === id).catch(() => {}); told(room); });
  }
  if (!send({ t: 'del', id })) R.dels.add(id); }
const left = (m) => {
  if (m.ttl === 'once') return 'view once';
  if (!m.dies) return '';
  const s = Math.max(0, Math.round((m.dies - Date.now()) / 1000));
  return s >= 3600 ? `${Math.ceil(s / 3600)}h` : s >= 60 ? `${Math.ceil(s / 60)}m` : `${s}s`;
};
function sweep() {
  if (!R) return;
  for (const m of [...R.msgs.values()]) {
    if (m.dies && m.dies <= Date.now()) remove(m.id);
    else if (m.dies) { const n = R.nodes.get(m.id)?.querySelector('.left'); if (n) n.textContent = left(m); }
  }
  if (R.cloud && R.stat) { if (R.live && !document.hidden) { R.stat.together++; R.statDirty = true; } saveStats(); }
  if (R.typingAt && R.typingAt < Date.now()) { R.typingAt = 0; drawHead(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && R) { sweep(); if (chatVisible()) { setUnread(0); seen(); } } });

function mediaEl(m) {
  const kind = m.mime.split('/')[0];
  if (kind === 'image') return h('img.media', { src: m.url, alt: 'Photo' });
  return h(`${kind}.media`, { src: m.url, controls: true, playsInline: true, preload: 'metadata' });
}
function viewOnce(m) {
  const body = m.url ? mediaEl(m) : h('p.quote', {}, m.text);
  sheet(h('p.tag', {}, 'One look. It is gone when you close this.'), body, closeBtn('Done looking'));
  R.viewing = m.id;
  whenClosed(() => { if (R?.viewing === m.id) { R.viewing = null; removeBoth(m.id); } });
}
function bodyOf(m) {
  const them = !m.me;
  if (R.cloud && m.mime && !m.url) {
    if (m.lost) return h('button', { onclick: () => fetchFile(m) }, 'Could not load. Try again');
    if (!m.loadingFile) {
      const recent = [...R.msgs.keys()].slice(-30).includes(m.id);
      if (!recent || R.loading || m.size > 3e6 || m.ttl === 'once') { if (recent && m.size <= 3e6 && m.ttl !== 'once') queueMicrotask(() => { if (R?.msgs.has(m.id)) fetchFile(m); }); else if (m.ttl !== 'once' || them) return h('button', { onclick: async () => { await fetchFile(m); if (m.ttl === 'once' && m.url) viewOnce(m); } }, m.ttl === 'once' ? 'Tap to view once' : `Load it (${(m.size / 1048576).toFixed(1)} MB)`); else return h('div.dim', {}, 'View-once file'); } else queueMicrotask(() => fetchFile(m));
    }
    return h('div.dim', {}, 'Loading...');
  }
  if (m.mime && !m.url) return h('div.dim', {}, `Receiving... ${m.got || 0}%`);
  if (m.ttl === 'once') return them ? h('button', { onclick: () => viewOnce(m) }, 'Tap to view once') : h('div.dim', {}, m.mime ? 'View-once file' : 'View-once message');
  if (m.mime) {
    if (m.scratch && !m.me && !m.clear && m.mime.startsWith('image/')) return (m.foil ||= foil(m));
    const el = mediaEl(m);
    if (m.mime.startsWith('audio/') || m.clear) return el;
    el.controls = false;
    return h('div.veil', {}, el, h('button', { onclick: () => { m.clear = true; drawMsg(m.id); } }, 'Tap to see'));
  }
  if (m.kind === 'card') {
    if (tooSpicy(m)) return h('div.dim', {}, 'A card above your boundary was hidden.');
    return h('div', {}, h(`div.art.${TICKETS[m.type] || 'devil'}`), h('div.tag', {}, m.type), h('div.txt', {}, m.text),
      them && h('div.row', {}, h('button.primary', { onclick: () => answer(m) }, 'Answer'), h('button', { onclick: () => skip() }, 'Skip')));
  }
  if (m.kind === 'sealed') {
    if (them && !m.clear) return h('div', {}, h('div.tag', {}, 'Sealed question'), h('button.primary', { onclick: () => { m.clear = true; drawMsg(m.id); } }, 'Break the seal'));
    return h('div', {}, h('div.tag', {}, 'Sealed question'), h('div.txt', {}, m.text));
  }
  if (m.kind === 'sticker') return stickerEl(m.text);
  if (m.kind === 'cute') return h('div', {}, h('div.txt', {}, m.text), m.yes ? h('div.tag', {}, 'Answer: yes. Obviously.') : them && dodge(m));
  if (m.fx === 'whisper' && them && !m.clear) return h('button.plain.hush', { 'aria-label': 'Whispered. Tap to hear it', onclick: () => { m.clear = true; drawMsg(m.id); } }, h('span', { 'aria-hidden': 'true' }, 'Lean in closer'), h('small', {}, 'whispered, tap'));
  return h('div.txt', {}, m.text);
}
function dodge(m) {
  let n = 0;
  const no = h('button', {}, 'No');
  no.style.left = '100px';
  const run = (e) => {
    e.preventDefault();
    const box = no.parentElement, spots = [[0, 56], [box.clientWidth - 120, 56], [100, 0], [60, 56]];
    const [x, y] = spots[n % spots.length];
    no.style.left = `${Math.max(0, x)}px`; no.style.top = `${y}px`;
    no.textContent = n < 5 ? 'No' : 'Yes';
    if (n < 6) toast(DODGES[n]); else yes();
    n++;
  };
  const yes = () => { m.yes = true; if (R.cloud) keepIt(`yes:${m.id}`, { y: 1 }, secs(m), true); else send({ t: 'cuteyes', id: m.id }); drawMsg(m.id); };
  no.addEventListener('pointerdown', run);
  no.addEventListener('keydown', (e) => { if (['Enter', ' '].includes(e.key)) run(e); });
  return h('div.dodge', {}, h('button.primary', { onclick: yes }, 'Yes'), no);
}
const jumbo = (m) => m.kind === 'text' && m.ttl !== 'once' && m.text.length < 26 && /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\s)+$/u.test(m.text) && !/\d/.test(m.text);
const clockOf = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
function drawMsg(id) {
  const m = R.msgs.get(id);
  if (!m) return;
  let node;
  if (m.kind === 'sys' || m.kind === 'event') {
    const e = m.kind === 'event' && EVENTS[m.type], show_ = e && !m.me;
    node = h(`div.msg.sys${e ? '.event' : ''}`, {}, h('span', {}, e ? eventText(m, m.me, R.peer.name) : m.text, h('small', {}, clockOf(m.at))), show_ && h('button', { onclick: () => follow(m) }, e[2]));
  } else {
    const special = ['card', 'sealed', 'cute'].includes(m.kind), loose = m.kind === 'sticker' || jumbo(m);
    node = h(`div.msg${m.me ? '.me' : '.them'}${m.kind === 'sticker' ? '.bare' : ''}${special ? '.special' : ''}${jumbo(m) ? '.jumbo' : ''}${m.mime && !m.mime.startsWith('audio') ? '.pic' : ''}${m.fx ? `.fx-${m.fx}` : ''}`, {},
      !loose && h('div.name', {}, m.me ? 'You' : R.peer.name), m.reply && h('div.ref', {}, m.reply), bodyOf(m),
      h('div.meta', {}, m.edited && h('span', {}, 'edited'), m.dies || m.ttl === 'once' ? h('span.left', { title: 'Time until it disappears' }, left(m)) : null, h('span', {}, clockOf(m.at)), m.me && tickEl(m)),
      (m.react || m.theirReact) && h('button.react', { 'aria-label': 'Reactions', onclick: () => acts(m) }, [...new Set([m.react, m.theirReact].filter(Boolean))].map((e) => h('span', {}, e)), m.react && m.react === m.theirReact && h('small', {}, '2')),
      h('button.plain.more', { 'aria-label': 'Message options', onclick: () => acts(m) }, icon('down')));
    gestures(node, m);
  }
  const old = R.nodes.get(id);
  if (old) { for (const c of ['follow', 'new']) if (old.classList.contains(c)) node.classList.add(c); old.replaceWith(node); } else R.ui.log.append(node);
  R.nodes.set(id, node);
}
// Groups what one person says in a row under one name, and adds the day.
function layout() {
  R.ui.log.querySelectorAll('.day').forEach((d) => d.remove());
  let last = null;
  const today = dayNo();
  for (const m of R.msgs.values()) {
    const node = R.nodes.get(m.id), d = dayNo(m.at);
    if (!node) continue;
    if (!last || dayNo(last.at) !== d) { node.before(h('div.day', {}, d === today ? 'Today' : d === today - 1 ? 'Yesterday' : new Date(m.at).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }))); last = null; }
    const flat = m.kind === 'sys' || m.kind === 'event';
    node.classList.toggle('follow', !flat && !!last && last.me === m.me && !['sys', 'event'].includes(last.kind) && m.at - last.at < 3e5);
    last = m;
  }
}
const QUICK = ['🔥', '😈', '🥵', '😂', '❤️', '👍'];
function react(m, e) {
  m.react = m.react === e ? '' : e;
  if (R.cloud) keepIt(`r:${m.id}`, { e: m.react }, secs(m), !!m.react); else send({ t: 'react', id: m.id, e: m.react });
  drawMsg(m.id);
  if (['🔥', '😈'].includes(m.react)) { const b = R.nodes.get(m.id).getBoundingClientRect(); shower(b.left + b.width / 2, b.top, 12); }
}
// Everything you can do with a message, in one small menu beside it.
function closeActs() { document.querySelector('.actswrap')?.remove(); }
function acts(m) {
  closeActs();
  const node = R.nodes.get(m.id), hidden = secret(m);
  if (!node) return;
  const go = (label, fn) => h('button', { onclick: () => { closeActs(); fn(); } }, label);
  const menu_ = h('div.acts', { role: 'menu' }, h('div.bar', {}, QUICK.map((e) => h('button', { 'aria-label': `React ${e}`, className: m.react === e ? 'on' : '', onclick: () => { closeActs(); react(m, e); } }, e)), h('button', { 'aria-label': 'More reactions', onclick: () => { closeActs(); moreReacts(m); } }, '＋')),
    !hidden && go('Reply', () => { setReply({ text: label(m) }); R.ui.input.focus(); }),
    !hidden && m.kind === 'text' && navigator.clipboard && go('Copy', async () => { try { await navigator.clipboard.writeText(m.text); toast('Copied'); } catch { toast('Could not copy'); } }),
    editable(m) && go('Edit', () => editMsg(m)), go(m.me ? 'Unsend for both' : 'Delete for both', () => unsend(m)));
  const wrap = h('div.actswrap', { onclick: (e) => { if (e.target === wrap) closeActs(); }, onkeydown: (e) => { if (e.key === 'Escape') closeActs(); } }, menu_);
  document.body.append(wrap);
  const b = node.getBoundingClientRect(), a = menu_.getBoundingClientRect();
  menu_.style.left = `${Math.max(8, Math.min(innerWidth - a.width - 8, m.me ? b.right - a.width : b.left))}px`;
  menu_.style.top = `${Math.max(8, b.bottom + 6 + a.height < innerHeight ? b.bottom + 6 : Math.max(8, Math.min(b.top - a.height - 6, innerHeight - a.height - 8)))}px`;
  menu_.querySelector('button').focus({ preventScroll: true });
}
const moreReacts = (m) => sheet(h('h3', {}, 'React'), h('div.emojis', {}, EMOJI.map((e) => h('button', { onclick: () => { dismiss(); react(m, e); } }, e))), closeBtn());
const secret = (m) => m.ttl === 'once' || (m.kind === 'sealed' && !m.me && !m.clear) || tooSpicy(m) || (m.fx === 'whisper' && !m.me && !m.clear);
// Swipe right to reply, double-tap for a quick 🔥, long-press to react.
function gestures(node, m) {
  let x0, y0, dx = 0, on = false, tap = 0, single, held = false;
  const reset = () => { node.style.transform = ''; node.classList.remove('sliding', 'armed'); on = false; dx = 0; x0 = null; };
  node.addEventListener('pointerdown', (e) => { held = false; if (e.button || e.target.closest('button, canvas, audio, video, a')) return; x0 = e.clientX; y0 = e.clientY; });
  node.addEventListener('pointermove', (e) => {
    if (x0 == null) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!on) {
      if (Math.abs(my) > 12 && Math.abs(my) > mx) { x0 = null; return; }
      if (mx < 12) return;
      on = true; node.classList.add('sliding'); node.setPointerCapture(e.pointerId);
    }
    dx = Math.max(0, Math.min(90, mx));
    node.style.transform = `translateX(${dx}px)`;
    if (dx > 56 !== node.classList.contains('armed')) { node.classList.toggle('armed'); if (dx > 56) navigator.vibrate?.(12); }
  });
  node.addEventListener('pointerup', () => {
    const go = on && dx > 56, still_ = !on && x0 != null;
    reset();
    if (go) { if (secret(m)) return toast('Open it first'); setReply({ text: label(m) }); R.ui.input.focus(); return; }
    // One tap opens the options, two taps send a quick 🔥. With a mouse, text can still be selected.
    if (!still_ || held) return;
    clearTimeout(single);
    if (Date.now() - tap < 300) { tap = 0; getSelection().removeAllRanges(); react(m, '🔥'); } else if (!String(getSelection())) { tap = Date.now(); single = setTimeout(() => { if (tap && R?.msgs.has(m.id)) acts(m); }, 300); }
  });
  node.addEventListener('pointercancel', reset);
  node.addEventListener('contextmenu', (e) => { if (e.target.closest('button, img, video')) return; e.preventDefault(); reset(); held = true; acts(m); });
}

async function attach(f) {
  let blob = f;
  const kind = f.type.split('/')[0];
  if (!['image', 'video', 'audio'].includes(kind)) return toast('Photos, videos and audio only');
  if (kind === 'image' && f.type !== 'image/gif') { // GIFs go as they are, or they would stop moving
    // Redrawing shrinks the photo and drops hidden data such as location.
    try {
      const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = h('canvas', { width: Math.max(1, Math.round(bmp.width * k)), height: Math.max(1, Math.round(bmp.height * k)) });
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
      if (!blob) throw 0;
    } catch { return toast('This browser cannot open that photo'); }
  }
  if (!R) return;
  if (blob.size > (R.cloud ? MAX_SAVED : MAX_FILE)) return toast(`Too big. Keep it under ${R.cloud ? 15 : 30} MB.`);
  if (kind !== 'image') return post({ kind: 'file', text: '', ttl: R.ttl }, blob);
  const url = URL.createObjectURL(blob);
  const go = (label, cls, extra) => h(`button${cls}`, { onclick: () => { dismiss(); post({ kind: 'file', text: '', ttl: R.ttl, ...extra }, blob); } }, label);
  sheet(h('h2', {}, 'Send this photo?'), h('img.media', { src: url, alt: 'Your photo' }), h('p', {}),
    h('div.menu', {}, go('Send', '.primary'), R.ttl !== 'once' && go('Make them scratch it', '', { scratch: true }), R.ttl !== 'once' && go('View once', '', { ttl: 'once' })), closeBtn('Cancel'));
  whenClosed(() => URL.revokeObjectURL(url));
}
// A foil layer they rub away. The picture opens fully once about half is gone.
function foil(m) {
  const img = mediaEl(m), cv = h('canvas', { width: 300, height: 300, 'aria-hidden': 'true' }), g = cv.getContext('2d', { willReadFrequently: true });
  let tall = 300;
  const coat = () => { // cut the foil to the photo's own shape so nothing looks stretched
    tall = cv.height = Math.round(300 * Math.min(3, (img.naturalHeight / img.naturalWidth) || 1));
    const paint = g.createLinearGradient(0, 0, 300, tall);
    [['#f7c59f', 0], ['#c9506d', 0.35], ['#ffd9c2', 0.55], ['#8e2747', 1]].forEach(([c, p]) => paint.addColorStop(p, c));
    g.fillStyle = paint; g.fillRect(0, 0, 300, tall);
    g.fillStyle = '#4a0d22'; g.font = '700 26px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText('Scratch me', 150, tall / 2 + 8);
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 46; g.lineCap = g.lineJoin = 'round';
  };
  coat();
  img.addEventListener('load', coat);
  let last = null, n = 0;
  const open = () => { if (m.clear) return; m.clear = true; m.foil = null; drawMsg(m.id); shower(); };
  const rub = (e) => {
    const r = cv.getBoundingClientRect(), p = [(e.clientX - r.left) / r.width * 300, (e.clientY - r.top) / r.height * tall];
    g.beginPath(); g.moveTo(...(last || p)); g.lineTo(p[0] + 0.1, p[1]); g.stroke(); last = p;
    if (++n % 8 === 0) { const d = g.getImageData(0, 0, 300, tall).data; let c = 0; for (let i = 3; i < d.length; i += 160) c += d[i] < 60; if (c / (d.length / 160) > 0.5) open(); }
  };
  cv.addEventListener('pointerdown', (e) => { try { cv.setPointerCapture(e.pointerId); } catch { /* fine without it */ } last = null; rub(e); });
  cv.addEventListener('pointermove', (e) => { if (last) rub(e); });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { last = null; });
  return h('div', {}, h('div.foil', {}, img, cv), h('button.plain.quick', { onclick: open }, 'Just show me'));
}
async function record() {
  if (R.rec) return R.rec.stop();
  const room = R;
  if (!navigator.mediaDevices || !window.MediaRecorder) return toast('This browser cannot record. Attach an audio file instead.');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast('Allow the microphone to send voice notes'); }
  const off = () => stream.getTracks().forEach((t) => t.stop());
  if (R !== room || room.rec) return off();
  const mime = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {}), parts = [];
  let drop = false;
  const limit = setTimeout(() => rec.state === 'recording' && rec.stop(), 60000);
  rec.ondataavailable = (e) => parts.push(e.data);
  rec.onstop = () => {
    clearTimeout(limit); off(); room.rec = null; room.ui.mic.replaceChildren(icon('mic')); room.ui.mic.classList.remove('rec');
    const b = new Blob(parts, { type: (rec.mimeType || 'audio/webm').split(';')[0] });
    if (!drop && R === room && b.size) post({ kind: 'file', text: '', ttl: R.ttl }, b);
  };
  room.rec = { stop: (x) => { drop = !!x; if (rec.state === 'recording') rec.stop(); } };
  rec.start();
  room.ui.mic.replaceChildren(icon('stop')); room.ui.mic.classList.add('rec');
  toast('Recording. Tap again to send.');
}

// ---------- incoming ----------
function setPrefs(m) {
  R.peer.level = lvl(m.level);
  R.peer.block = (Array.isArray(m.block) ? m.block : []).filter((k) => Object.hasOwn(TOPICS, k));
  drawHead(); drawPlay();
}
function receive(m) {
  if (R.cloud) {
    // Saved things come only from the database; the direct link carries what happens live.
    if (m.t === 'poke') return void R.sync.pull();
    if (m.t === 'at') { R.peerGame = str(m.g, 10) || null; return; }
    if (!['typing', 'guess', 'round', 'owe', 'spin'].includes(m.t)) return;
  }
  if (R.games.receive(m) || R.slam.receive(m)) return;
  const mine = R.msgs.get(m.id);
  switch (m.t) {
    case 'hello':
      R.peer.name = str(m.name, 30) || R.peer.name;
      if (R.o.role === 'guest' && Array.isArray(m.qs)) R.slam.custom(customQs(m.qs));
      if (friends.find(R.o.room)) friends.save(R.o, R.peer.name); // keeps the name fresh and this chat on top
      setPrefs(m); R.slam.draw();
      break;
    case 'prefs': setPrefs(m); break;
    case 'typing': R.typingAt = Date.now() + 3500; drawHead(); break;
    case 'msg': incoming(JSON.parse(m.m)); break;
    case 'chunk': chunk(m); break;
    case 'ack': { const x = R.out.get(m.id); R.out.delete(m.id); if (x) { x.acked = true; const n = R.nodes.get(m.id)?.querySelector('.tick'); if (n) n.replaceWith(tickEl(x)); } break; }
    case 'del': R.inbound.delete(m.id); R.seen.add(m.id); remove(m.id); break;
    case 'burn': burn(); toast(`${R.peer.name} burned the chat`); break;
    case 'react': if (mine) { mine.theirReact = str(m.e, 16); drawMsg(m.id); if (mine.theirReact) { bell.notify('You have a new reaction'); if (['🔥', '😈'].includes(mine.theirReact)) shower(); } } break;
    // Each person can change only their own words.
    case 'edit': if (mine && !mine.me && ['text', 'card', 'sealed'].includes(mine.kind) && mine.ttl !== 'once' && str(m.text)) { mine.text = str(m.text); mine.edited = true; drawMsg(m.id); drawTable(); } break;
    case 'cuteyes': if (mine?.kind === 'cute') { mine.yes = true; drawMsg(m.id); shower(); toast('They said yes. Of course they did.'); } break;
    case 'tot': if (lvl(m.level) <= R.level) { R.tot = { id: str(m.id, 40), a: str(m.a, 80), b: str(m.b, 80) }; drawPlay(); tellGame('tot', `${R.peer.name} started This or that`); } break;
    case 'totvote': if (R.tot?.id === m.id) { R.tot.voted = true; reveal(); drawPlay(); } break;
    case 'totshow': if (R.tot?.id === m.id && R.tot.mine != null && R.tot.theirs == null) totDone(m.c ? 1 : 0); break;
    case 'friend': onFriend(m); break;
    case 'bye': burn(); R.games.forget(); R.slam.forget(); toast(`${R.peer.name} left and burned the chat`); break;
  }
}
// Only known kinds, sizes and names get through, whoever sent them.
function clean(x) {
  const m = { id: str(x.id, 40), kind: ['text', 'file', 'card', 'sealed', 'cute', 'sticker', 'sys', 'event'].includes(x.kind) ? x.kind : 'text', text: str(x.text), reply: str(x.reply, 800),
    ttl: Object.hasOwn(TTL, x.ttl) ? x.ttl : 'h1', type: ['truth', 'dare', 'flirt'].includes(x.type) || (x.kind === 'event' && Object.hasOwn(EVENTS, x.type)) ? x.type : '', level: lvl(x.level), fx: x.fx && Object.hasOwn(EFFECTS, x.fx) ? x.fx : '', me: false, at: Date.now() };
  if (!m.id || (m.kind === 'sticker' && !Object.hasOwn(STICKERS, m.text))) return null;
  if (m.kind === 'file' && (!/^(image\/(jpeg|png|webp|gif)|video\/[\w.+-]+|audio\/[\w.+-]+)$/.test(x.mime) || !(x.size > 0 && x.size <= MAX_FILE))) return null;
  return m;
}
function incoming(x) {
  const m = clean(x);
  if (!m) return;
  if (R.seen.has(m.id)) return send({ t: 'ack', id: m.id });
  if (m.kind === 'file') {
    m.mime = x.mime; m.scratch = x.scratch === true;
    R.inbound.set(m.id, { size: x.size, parts: [], got: 0 });
    if (R.msgs.has(m.id)) return; // a resend after a dropped connection
    return add(m);
  }
  R.seen.add(m.id);
  add(m);
  send({ t: 'ack', id: m.id });
}
function chunk({ id, i, d }) {
  const f = R.inbound.get(id), m = R.msgs.get(id);
  if (!f || !m || i !== f.parts.length || !d?.byteLength) return;
  f.parts.push(d); f.got += d.byteLength;
  if (f.got > f.size) { R.inbound.delete(id); return remove(id); }
  if (f.got < f.size) { const p = Math.floor(f.got / f.size * 100); if (p !== m.got) { m.got = p; drawMsg(id); } return; }
  m.url = URL.createObjectURL(new Blob(f.parts, { type: m.mime }));
  R.inbound.delete(id); R.seen.add(id);
  drawMsg(id);
  send({ t: 'ack', id });
}

// ---------- studio ----------
function studioGate(error) {
  const first = !vault.exists();
  app.replaceChildren(h('div.gate', {}, h('h1', {}, first ? 'Set up your studio.' : 'Studio'),
    h('p.dim', {}, first ? 'Your setups stay on this device, locked with a passcode. There is no recovery if you forget it.' : 'Enter your passcode.'),
    h('form.sheet', { onsubmit: async (e) => {
      const { pass } = formData(e);
      try { const v = await vault.open(pass); await v.save(); studio(v); } catch { studioGate('Wrong passcode.'); }
    } }, error && h('p.err', {}, error), h('label', {}, 'Passcode', h('input', { name: 'pass', type: 'password', required: true, minLength: 6, autocomplete: first ? 'new-password' : 'current-password' })),
      h('button.primary.wide', {}, first ? 'Create' : 'Open')),
    !first && h('button.plain', { onclick: () => confirmBox('Erase the studio?', 'Every saved room, question and card on this device goes.', 'Erase', () => { vault.reset(); studioGate(); }) }, 'Forgot it? Erase and start again')));
}
function studio(v) {
  const d = v.data;
  const save = async () => { await v.save(); studio(v); };
  const del = (list, i) => h('button', { onclick: () => { list.splice(i, 1); save(); } }, 'Remove');
  const open = (r) => enter({ role: 'host', room: r.room, host: d.name, name: d.name, pin: r.pin, intro: r.intro, theme: r.theme, questions: [...d.questions, ...r.questions], cards: d.cards, answers: d.answers });
  app.replaceChildren(h('div.scroll', {},
    h('div.row', {}, h('h1.grow', {}, 'Studio'), h('button', { onclick: () => studioGate() }, 'Lock')),
    h('div.block', {}, h('h2', {}, 'My rooms'),
      d.rooms.length ? d.rooms.map((r, i) => h('div.item', {}, h('div', {}, h('b', {}, r.label), h('div.small.dim', {}, `PIN ${r.pin}`)),
        h('button', { onclick: () => share(roomUrl({ ...r, host: d.name })) }, 'Link'), h('button.primary', { onclick: () => open(r) }, 'Enter'), del(d.rooms, i))) : h('p.dim', {}, 'No rooms yet. Make one below.')),
    h('div.block', {}, h('h2', {}, 'New room'), h('form', { onsubmit: (e) => {
      const f = formData(e);
      d.name = f.name;
      d.rooms.push({ room: rid(16), label: f.label, pin: f.pin, intro: f.intro, theme: f.theme, questions: f.questions.split('\n').map((x) => x.trim()).filter(Boolean) });
      save();
    } }, nameField(d.name), h('label', {}, 'Who is it for? (only you see this)', h('input', { name: 'label', required: true, maxLength: 40 })), pinField(),
      h('label', {}, 'First line they see', h('input', { name: 'intro', maxLength: 200 })),
      h('label', {}, 'Questions just for them, one per line', h('textarea', { name: 'questions' })),
      h('label', {}, 'Opening look', h('select', { name: 'theme' }, Object.entries(THEMES).map(([k, t]) => h('option', { value: k }, t.name)))),
      h('button.primary', {}, 'Create room'))),
    h('div.block', {}, h('h2', {}, 'My cards'), d.cards.map((c, i) => h('div.item', {}, h('div', {}, c.text, h('div.small.dim', {}, `${c.type}, ${LEVELS[lvl(c.level)].name}`)), del(d.cards, i))),
      h('form', { onsubmit: (e) => { const f = formData(e); d.cards.push({ text: f.text, type: f.type, level: +f.level }); save(); } },
        h('label', {}, 'Card', h('input', { name: 'text', required: true, maxLength: 300 })),
        h('div.row', {}, h('label.grow', {}, 'Type', h('select', { name: 'type' }, ['truth', 'dare', 'flirt'].map((t) => h('option', { value: t }, t)))),
          h('label.grow', {}, 'Level', h('select', { name: 'level' }, Object.entries(LEVELS).map(([i, l]) => h('option', { value: i }, l.name))))),
        h('button', {}, 'Add card'))),
    h('div.block', {}, h('h2', {}, 'Questions for every room'), d.questions.map((q, i) => h('div.item', {}, h('div', {}, q), del(d.questions, i))),
      h('form', { onsubmit: (e) => { d.questions.push(formData(e).q); save(); } }, h('label', {}, 'Question', h('input', { name: 'q', required: true, maxLength: 200 })), h('button', {}, 'Add question'))),
    h('div.block', {}, h('h2', {}, 'My slambook page'), h('p.dim', {}, 'Filled in ahead of time. It stays sealed until they finish theirs.'),
      h('form', { onsubmit: async (e) => { d.answers = Object.fromEntries(Object.entries(formData(e)).filter(([, x]) => x)); await v.save(); toast('Saved'); } },
        PREFILL.map((q) => h('label', {}, q.q.split('{n}').join('them'), h('input', { name: q.id, maxLength: 600, value: d.answers[q.id] || '' }))), h('button.primary', {}, 'Save my page')))));
}

// ---------- start ----------
function route(first) {
  const at = /^#@([a-z][a-z0-9_]{2,19})$/.exec(location.hash.toLowerCase());
  if (at && R?.person?.username === at[1]) return;
  if (R) closeRoom();
  social.closeView();
  if (location.hash === '#studio') return studioGate();
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(SESSION)); } catch { /* ignore */ }
  const inv = location.hash.startsWith('#r=') ? readInvite() : null;
  if (saved && !at && (!inv || inv.room === saved.room)) return enter(saved);
  const known = inv && friends.find(inv.room);
  if (known) return enter(friends.entry(known));
  if (inv) return gate(inv);
  if (location.hash !== '#quick' && !location.hash.startsWith('#r=')) {
    if (!cloud.me) { setTheme(theme()); return social.welcome(!!at); }
    const page = { '#find': social.find, '#me': social.mine, '#admin': social.admin }[location.hash];
    return at ? social.open(at[1]) : (page || social.chats)();
  }
  // Without an account: straight to the last saved person.
  const [latest] = friends.all();
  if (first === true && latest && location.hash === '#quick') return enter(friends.entry(latest));
  home();
  if (location.hash.startsWith('#r=')) toast('That invite link is broken. Ask for a new one.');
}
addEventListener('hashchange', () => route());
// The iPhone keyboard slides over the page instead of shrinking it, which would hide the message box.
if (IOS && window.visualViewport) {
  const v = visualViewport, root = document.documentElement;
  const fit = () => {
    if (v.scale > 1.05) return; // zoomed in by hand
    const up = innerHeight - v.height > 120;
    root.classList.toggle('keys', up);
    if (up) root.style.setProperty('--seen', `${Math.round(v.height)}px`); else root.style.removeProperty('--seen');
    if (up && R) { scrollTo(0, 0); if (R.tab === 'chat' && document.activeElement === R.ui.input) R.ui.log.scrollTop = 1e9; }
  };
  v.addEventListener('resize', fit);
}
addEventListener('beforeunload', (e) => { if (R?.cloud ? R.sync.pending() : R?.msgs.size) e.preventDefault(); });
const social = createSocial({ app, hero, secret: holdForStudio, openChat: openPerson, pickTheme, bellBtn, bellOn, bellSheet, installBtn, eventText, oldRooms: () => savedRooms('Your saved rooms'), inRoom: () => R?.person?.username,
  go: (u) => { const want = u ? `#@${u}` : ''; if (location.hash === want) route(); else location.hash = want; }, land: () => route(),
  onPeople: (list) => {
    if (!R?.person) return;
    const p = list.find((x) => x.username === R.person.username);
    if (!p?.friends) { const n = R.peer.name; location.hash = ''; return toast(`${n} is no longer connected with you`); }
    const was = JSON.stringify([R.person.mine, R.person.note, R.person.bio, R.person.look]);
    R.person = p; R.peer.name = nameOf(p); drawHead();
    if (was !== JSON.stringify([p.mine, p.note, p.bio, p.look])) { for (const id of R.nodes.keys()) drawMsg(id); drawPlay(); R.slam.draw(); }
  } });
cloud.whenSignedOut(async () => { if (!cloud.me) return; await cloud.logout(false); social.reset(); clearHash(); route(); toast('You were logged out'); });
if (await cloud.resume()) { setTheme(localStorage.getItem('dark.look2') || theme()); if (bell.allowed()) cloud.registerDevice(); }
route(true);
