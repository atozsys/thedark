import { $, h, pick, str, lvl, toast, modal, dismiss, whenClosed, sheet, closeBtn, confirmBox, formData } from './ui.js';
import { Link, rid } from './net.js';
import * as vault from './vault.js';
import { createGames, GAMES } from './games.js';
import { createCall } from './call.js';
import * as friends from './friends.js';
import * as bell from './notify.js';
import * as cloud from './cloud.js';
import { createSync } from './sync.js';
import { createSocial, face, nameOf, seenText } from './social.js';
import { shower, setStill, isStill, repaint } from './fx.js';
import { LEVELS, TOPICS, QUESTIONS, ROASTS, CARDS, PAIRS, MATCH, CLASH, METER, DODGES, STICKERS, EMOJI, THEMES, EFFECTS, LINES } from './decks.js';

function setTheme(t) {
  if (!Object.hasOwn(THEMES, t)) t = 'club';
  const root = document.documentElement;
  root.dataset.theme = t;
  root.dataset.mode = THEMES[t].light ? 'light' : 'dark';
  $('meta[name=theme-color]').content = THEMES[t].bar;
  repaint();
  if (cloud.me) localStorage.setItem('dark.look', t);
  if (!R || R.cloud || R.o.theme === t) return;
  // Your look is yours: it stays for this room and never changes theirs.
  R.o.theme = t;
  sessionStorage.setItem(SESSION, JSON.stringify({ ...R.o, fresh: false }));
  if (friends.find(R.o.room)) friends.save(R.o, R.peer.name);
}
function pickTheme() {
  const list = h('div.looks', {}, Object.entries(THEMES).map(([k, t]) => h('button', { 'data-theme': k, 'data-mode': t.light ? 'light' : 'dark', 'aria-pressed': String(k === theme()), onclick: (e) => {
    setTheme(k);
    for (const b of list.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
  } }, h(`span.art.${t.hero}`), h('b', {}, t.name))));
  sheet(h('h2', {}, 'Pick a look'), h('p.dim', {}, 'Only changes your screen.'), list, closeBtn('Done'));
}
const theme = () => document.documentElement.dataset.theme;
const hero = (props = {}) => h('div.hero', { 'aria-hidden': 'true', ...props });

// "Add to Home screen". Chrome on Android hands us its own install prompt to show on request.
let installer = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; document.querySelectorAll('.install').forEach((b) => { b.hidden = false; }); });
addEventListener('appinstalled', () => { installer = null; document.querySelectorAll('.install').forEach((b) => { b.hidden = true; }); });
const installBtn = () => h('button.install', { hidden: !installer, onclick: async () => { const i = installer; if (!i) return; i.prompt(); await i.userChoice; installer = null; document.querySelectorAll('.install').forEach((b) => { b.hidden = true; }); } }, 'Put The Dark on my home screen');

const themeBtn = () => h('button.plain', { onclick: pickTheme }, 'Change the look');

const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
const roomUrl = (r) => `${location.href.split('#')[0]}#r=${pack({ r: r.room, n: r.host, i: r.intro || '', t: r.theme })}`;
function readInvite() {
  try {
    const o = unpack(location.hash.slice(3));
    if (!/^[a-z0-9]{8,32}$/.test(o.r)) return null;
    return { room: o.r, host: str(o.n, 30) || 'Someone', intro: str(o.i, 200), theme: Object.hasOwn(THEMES, o.t) ? o.t : 'club' };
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

const savedRooms = (title) => { const mine = friends.all(); return mine.length ? h('div.sheet.friends', {}, h('h2', {}, title), mine.map((f) => h('div.item', {}, h('b', {}, f.friend), h('button.primary', { 'aria-label': `Open chat with ${f.friend}`, onclick: () => enter(friends.entry(f)) }, 'Open chat')))) : null; };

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
const ttlName = (k) => (k === 'keep' && R.cloud ? 'Never' : TTL[k][0]);
const MAX_FILE = 30 * 1024 * 1024, MAX_SAVED = 15 * 1024 * 1024; // the free database has limited room
const SESSION = 'slam.room';
let R = null; // the open room; lives in memory only

const customQs = (list) => (Array.isArray(list) ? list : []).slice(0, 30).map((q, i) => ({ id: `c${i}`, q: str(q, 200) })).filter((q) => q.q);

function enter(o) {
  // Room name and PIN survive a refresh in this tab. Chats and answers do not.
  const { keys, person } = o;
  o.cid ||= rid(20);
  if (!keys) sessionStorage.setItem(SESSION, JSON.stringify({ ...o, fresh: false }));
  const known = o.answers || {};
  R = {
    o, cloud: keys && new cloud.Room(keys), person, loading: !!keys, tab: 'slam', level: 1, block: [], ttl: keys ? 'keep' : 'h1', reply: null, unread: 0, step: 0,
    qs: [...QUESTIONS, ...customQs(o.questions)], answers: { ...known }, done: false,
    peer: { name: person ? nameOf(person) : o.role === 'guest' ? o.host : 'Your guest', level: null, block: [], done: false, answers: null },
    msgs: new Map(), nodes: new Map(), seen: new Set(), inbound: new Map(), out: new Map(), dels: new Set(), burn: false,
    edits: new Map(), tot: null, score: [0, 0], live: false, typingAt: 0,
  };
  if (o.role === 'host' && R.qs.every((q) => R.answers[q.id])) R.done = true;
  if (R.cloud) try { R.answers = JSON.parse(localStorage.getItem(draftKey())) || {}; } catch { /* start fresh */ }
  setTheme(o.theme);
  buildRoom();
  R.link = new Link({
    role: o.role, room: o.room, pin: o.pin, cid: o.cid,
    on: {
      status: (s) => { R.live = s === 'live'; R.state = s; drawHead(); drawPlay(); },
      ready: ({ newPeer }) => {
        if (R.cloud) { R.call.end(null, false); R.games.sync(); R.sync.pull(); return; }
        if (!R.met) { R.met = true; bell.notify('Someone is here for you'); }
        if (newPeer) { R.out.clear(); R.dels.clear(); R.edits.clear(); R.burn = false; R.peer.done = false; R.peer.answers = null; R.tot = null; R.games.forget(); }
        R.call.end(null, false);
        hello(); R.games.sync();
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
        if (R.cloud) return; // the saved chat works without the direct link
        const name = R.o.name, inv = R.o;
        closeRoom();
        gate(inv, { badpin: 'Wrong PIN. Try again.', locked: 'Too many wrong PINs. Wait a minute.', full: 'This room already has two people in it.' }[why], name);
      },
    },
  });
  R.call = createCall({ h, link: R.link, send, live: () => R?.live, name: () => R?.peer.name, toast, shell: app });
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
  if (loud && !there) cloud.ring(room.person.username);
}
function openPerson(person, unread) {
  if (R?.person?.username === person.username) return;
  closeRoom();
  social.closeView();
  cloud.pairWith(person).then((keys) => {
    if (location.hash.toLowerCase() !== `#@${person.username}`) return;
    enter({ role: keys.who === 'h' ? 'host' : 'guest', room: keys.room, pin: keys.pin, cid: keys.cid, host: nameOf(person), name: cloud.me.name, theme: theme(), keys, person });
    show(unread ? 'chat' : 'us');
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
const ORDER = (r) => (r.id.startsWith('p:') ? 0 : r.id.startsWith('m:') ? 1 : r.mine ? 2 : 3);
// Rows from the database: everything on opening, then only what changed.
function fromCloud(rows, first) {
  const list = first ? [...rows].sort((a, b) => ORDER(a) - ORDER(b) || (ORDER(a) === 1 ? b.age_s - a.age_s || (a.data?.at || 0) - (b.data?.at || 0) : a.seq - b.seq)) : [...rows].sort((a, b) => ORDER(a) - ORDER(b) || a.seq - b.seq);
  R.loading = first;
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
  emptyNote(); drawHead(); drawSlam(); drawPlay(); drawUs();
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
        if (typeof data.text === 'string' && data.text !== m.text && !(mine && R.sync.pending())) { m.text = str(data.text); m.edited = true; drawTable(); }
        if (!m.bar) drawMsg(id);
        return;
      }
      const x = clean(data);
      if (!x) return;
      Object.assign(x, { me: mine, seq: r.seq, acked: true, edited: !!data.edited, at: Date.now() - r.age_s * 1000 });
      if (r.left_s != null) x.dies = Date.now() + r.left_s * 1000;
      if (x.kind === 'file') { Object.assign(x, { mime: data.mime, size: data.size, scratch: data.scratch === true, from: r.who }); }
      return add(x);
    }
    case 'r': if (m) { const e = str(data?.e, 16); if (mine) { if (R.sync.pending()) return; m.react = e; } else { const news = e && e !== m.theirReact && !R.loading; m.theirReact = e; if (news) { bell.notify('New reaction'); if (['💋', '🔥', '😈'].includes(e)) shower(); } } drawMsg(id); } return;
    case 'yes': if (m?.kind === 'cute' && data && !m.yes) { m.yes = true; drawMsg(id); if (!R.loading && !mine) { shower(); toast('They said yes. Of course they did.'); } } return;
    case 'p': if (!data) return; if (mine) { if (R.sync.pending()) return; R.level = lvl(data.level); R.block = (Array.isArray(data.block) ? data.block : []).filter((k) => Object.hasOwn(TOPICS, k)); drawHead(); drawPlay(); } else setPrefs(data); return;
    case 'read': if (!data) return; if (mine) cloud.markRead(R.o.room, +data.seq || 0); else { R.theirRead = Math.max(R.theirRead || 0, +data.seq || 0); drawTicks(); } return;
    case 'seal': if (id === 'slam') return slamRow(r); // falls through to the games
    case 'round': case 'o': R.games.restore(r.id, r.body, data, mine);
  }
}
function slamRow({ body, data, mine }) {
  if (mine) {
    if (R.sync.pending()) return;
    if (body === null) { if (R.done) { R.done = false; R.answers = {}; R.step = 0; } else return; } else if (data && typeof data === 'object') { R.answers = data; R.done = true; }
  } else {
    const had = R.peer.done, first = !R.peer.answers;
    R.peer.done = body !== null; R.peer.answers = data && typeof data === 'object' ? data : null;
    if (!R.loading && R.peer.done && !had && !R.done) toast(`${R.peer.name} sealed their page. Your turn.`);
    if (!R.loading && R.peer.answers && first) shower();
  }
  if (!R.ui.slam.contains(document.activeElement)) drawSlam();
}
// Tell them how far you have read, once per new message.
function seen() {
  if (!R?.cloud || !R.ready || !chatVisible()) return;
  const top = Math.max(0, ...[...R.msgs.values()].filter((m) => !m.me).map((m) => m.seq || 0));
  if (top <= (R.readPut || 0)) return;
  R.readPut = top;
  if (top <= cloud.readUpTo(R.o.room)) return;
  cloud.markRead(R.o.room, top);
  keepIt('read', { seq: top });
}
const tick = (m) => (m.failed ? 'not sent' : !m.acked ? 'waiting' : !R.cloud ? 'delivered' : m.seq && R.theirRead >= m.seq ? 'seen' : 'sent');
function drawTicks() { for (const [id, n] of R.nodes) { const t = n.querySelector('.tick'); if (t) t.textContent = tick(R.msgs.get(id)); } }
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
  send({ t: 'hello', name: R.o.name, level: R.level, block: R.block, done: R.done, qs: R.o.role === 'host' ? (R.o.questions || []) : null });
  trade();
}
// Answers leave this phone only once both people have finished.
function trade() { if (R.done && R.peer.done) send({ t: 'slam', a: R.answers }); }

const playLevel = () => (R.peer.level == null ? R.level : Math.min(R.level, R.peer.level));
const blocked = () => new Set([...R.block, ...R.peer.block]);
const playable = (list) => { const b = blocked(), l = playLevel(); return list.filter((c) => c.level <= l && !(c.topics || []).some((t) => b.has(t))); };

function closeRoom() {
  if (!R) return;
  clearInterval(R.sweep);
  R.rec?.stop(true);
  R.call.end(null, false); R.games.stop();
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
    who: h('button.who', { 'aria-label': 'Profile', onclick: profile }), level: h('button', { onclick: boundaries }),
    us: h('section.pane.scroll', { 'aria-label': 'Us' }), slam: h('section.pane.scroll', { 'aria-label': 'Slambook' }), play: h('section.pane.scroll', { 'aria-label': 'Play' }),
    chat: h('section.pane.chat', { 'aria-label': 'Chat' }), log: h('div.log'), reply: h('div.replying'),
    badge: h('span.badge', { hidden: true }),
    tabs: h('nav.tabs', { role: 'tablist' }, R.cloud && tab('us', 'Us'), tab('slam', 'Slambook'), tab('play', 'Play'), tab('chat', 'Chat')),
  };
  R.ui.tabs.lastChild.append(R.ui.badge);
  app.replaceChildren(h('div.room', {},
    h('header.head', {}, R.cloud && h('button.plain.backto', { 'aria-label': 'Back to chats', onclick: () => { location.hash = ''; } }, '‹'), R.ui.who, h('button', { 'aria-label': 'Call', onclick: askCall }, '📞'), R.ui.level, h('button', { onclick: menu }, 'Menu')),
    h('div.body', {}, R.ui.us, R.ui.slam, R.ui.play, R.ui.chat), R.ui.tabs));
  buildChat(); buildPlay(); drawHead(); drawSlam(); drawPlay(); drawUs(); show(R.cloud ? 'us' : 'slam');
}
function show(id) {
  R.tab = id;
  for (const p of ['us', 'slam', 'play', 'chat']) {
    R.ui[p].style.display = p === id ? '' : 'none';
    R.ui.tabs.querySelector(`.t-${p}`)?.setAttribute('aria-selected', p === id);
  }
  const pane = R.ui[id]; pane.classList.remove('enter'); void pane.offsetWidth; pane.classList.add('enter');
  if (id === 'play' && R.game) R.ui.tiles[R.game].classList.remove('ping');
  if (id === 'chat') { setUnread(0); R.ui.log.scrollTop = 1e9; seen(); }
  if (id === 'us') drawUs();
}
const chatVisible = () => !document.hidden && (R.tab === 'chat' || matchMedia('(min-width:900px)').matches);
function drawHead() {
  if (!R) return;
  const text = R.live ? (R.typingAt > Date.now() ? 'typing...' : 'here with you') : R.cloud ? (R.synced === false ? 'connecting...' : seenText(R.person.seen) || 'away') : R.state === 'offline' ? 'connecting...' : 'not here right now';
  R.ui.who.replaceChildren(h('b', {}, R.peer.name), h(`span.state.small.dim${R.live ? '.live' : ''}`, {}, text));
  if (R.ui.typing) R.ui.typing.hidden = !(R.live && R.typingAt > Date.now());
  R.ui.level.textContent = LEVELS[playLevel()].name;
}
function menu() {
  const go = (label, fn) => h('button', { onclick: () => { dismiss(); fn(); } }, label);
  sheet(h('h2', {}, 'Menu'), h('div.menu', {},
    R.o.role === 'host' && !R.cloud && go('Invite link and PIN', invite), go('Boundaries', boundaries),
    go('Change the look', pickTheme),
    go(isStill() ? 'Turn the motion on' : 'Calm the motion', () => setStill(!isStill())),
    installBtn(), bellBtn(),
    !R.cloud && friends.all().length ? go('My people', () => { const l = () => { closeRoom(); clearHash(); home(); }; if (R.msgs.size) confirmBox('Close this chat?', 'Your copy of the messages goes. Theirs stays until the timers end.', 'Close it', l); else l(); }) : null,
    go('Burn the chat on both phones', askBurn), R.cloud ? go('Remove, block or report', () => social.more(R.person)) : go('Leave room', leave)),
  h('p.small.dim', {}, R.cloud ? 'Only the two of you can read this chat. Timers cannot stop a screenshot.' : 'Only two people fit in a room. Timers cannot stop a screenshot.'), closeBtn());
}
// ---------- profile and friends ----------
function drawUs() {
  if (!R?.cloud) return;
  const p = R.person, last = [...R.msgs.values()].filter((m) => m.kind !== 'sys').pop();
  const tile = (art, name, fn, note) => h('button.tile', { onclick: fn }, h(`span.art.${art}`), h('span', {}, name), note && h('small', {}, note));
  R.ui.us.replaceChildren(h('div', {}, h('div.card', {}, face(p.look, true), h('h1', {}, nameOf(p)), h('p.dim', {}, `@${p.username}`),
    h('div.chips.center', {}, h('button', { onclick: () => social.connect(p, drawUs) }, `Your ${str(p.mine.as, 30) || 'Friend'} ✎`), p.note.as && h('span.bond', {}, `Calls you: ${str(p.note.as, 30)}`)), p.bio && h('p.quote', {}, p.bio)),
  h('div.tiles', {}, tile('lips', 'Chat', () => show('chat'), R.unread ? `${R.unread} new` : last ? '' : 'Say something first'), tile('envelope', 'Slambook', () => show('slam'), R.done && R.peer.answers ? 'Both open' : R.done ? 'Yours is sealed' : R.peer.done ? 'Your turn' : ''),
    tile('dice', 'Truth, dare or flirt', () => { show('play'); openGame(null); }), tile('neon', 'Call', askCall)),
  h('h2.more', {}, 'Games'), h('div.tiles', {}, Object.entries(R.ui.tiles).map(([k, t]) => h('button.tile', { className: t.className, onclick: () => { show('play'); openGame(k); } }, t.firstChild.cloneNode(), h('span', {}, t.lastChild.textContent))))));
}
function profile() {
  if (R.cloud) return show('us');
  const kept = friends.find(R.o.room), who = R.peer.name;
  sheet(h('div.art.lips.face', { 'aria-hidden': 'true' }), h('h2', {}, who), h('p.dim', {}, R.live ? 'Here with you' : 'Not here right now'),
    h('div.menu', {},
      kept ? null : h('button.primary', { disabled: !R.met, onclick: () => { dismiss(); befriend(); } }, 'Add as friend'),
      bellBtn(), h('button', { onclick: () => { dismiss(); askCall(); } }, 'Call'), h('button', { onclick: () => { dismiss(); boundaries(); } }, 'Boundaries'),
      kept && h('button', { onclick: () => confirmBox(`Remove ${who}?`, 'They come off your list on this phone. You would need the link and PIN to come back.', 'Remove', () => { friends.remove(R.o.room); toast('Removed'); }) }, 'Remove friend')),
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
const bellBtn = () => (!bell.supported ? h('p.small.dim', {}, 'To get notifications on iPhone, add The Dark to the home screen first.')
  : bell.allowed() ? h('button', { disabled: true }, 'Notifications are on')
    : bell.refused() ? h('p.small.dim', {}, 'Notifications are blocked. Allow them in the browser settings for this site.')
      : h('button', { onclick: async () => { const ok = await bell.ask(); if (ok) cloud.registerDevice(); dismiss(); if (!R && cloud.me && !location.hash) social.chats(); toast(ok ? 'Notifications are on' : 'Notifications stay off'); } }, 'Turn on notifications'));
function askCall() {
  if (R.cloud && !R.live) return sheet(h('h2', {}, `${R.peer.name} is not here.`), h('p', {}, 'Calls connect when you both have this chat open.'), h('div.menu', {}, h('button.primary', { onclick: () => { dismiss(); post({ kind: 'sys', text: `${R.o.name} wants to call you. Open this chat.` }); toast('Asked'); } }, 'Ask them to come')), closeBtn('Not now'));
  sheet(h('h2', {}, `Call ${R.peer.name}?`), h('p.dim', {}, 'It rings on their phone. They choose whether to answer, and with what.'),
    h('div.menu', {}, h('button.primary', { onclick: () => { dismiss(); R.call.start(true); } }, 'Video call'), h('button', { onclick: () => { dismiss(); R.call.start(false); } }, 'Voice call')), closeBtn('Not now'));
}
function boundaries() {
  const draft = { level: R.level, block: new Set(R.block) };
  const levels = h('div.levels', {}, LEVELS.map((l, i) => h('button', { 'aria-pressed': i === draft.level, className: i === draft.level ? 'on' : '', onclick: (e) => {
    draft.level = i;
    [...levels.children].forEach((b) => { b.className = b === e.currentTarget ? 'on' : ''; b.setAttribute('aria-pressed', b === e.currentTarget); });
  } }, l.name, h('small', {}, l.blurb))));
  sheet(h('h2', {}, 'How far do we go?'),
    h('p.dim', {}, 'The room plays at the lower of your two choices. Change it whenever you like.'), levels,
    h('h3', {}, 'Leave these out'), h('p.dim.small', {}, 'We skip them quietly.'),
    Object.entries(TOPICS).map(([k, label]) => h('label.check', {}, h('input', { type: 'checkbox', checked: draft.block.has(k), onchange: (e) => draft.block[e.target.checked ? 'add' : 'delete'](k) }), label)),
    h('button.primary.wide', { onclick: () => {
      R.level = draft.level; R.block = [...draft.block];
      if (R.cloud) keepIt('p', { level: R.level, block: R.block }); else send({ t: 'prefs', level: R.level, block: R.block });
      dismiss(); drawHead(); drawPlay(); R.nodes.forEach((_, id) => drawMsg(id));
      toast(`Playing at ${LEVELS[playLevel()].name}`);
    } }, 'Save'), closeBtn('Cancel'));
}

// ---------- slambook ----------
function drawSlam() {
  const box = R.ui.slam;
  if (!R.done) return drawQuestion(box);
  const wipe = h('button.plain', { onclick: () => confirmBox('Wipe your answers?', 'They disappear from both phones.', 'Wipe', () => {
    R.done = false; R.answers = {}; R.step = 0; if (R.cloud) { const room = R; room.sync.do('seal:slam', async () => { await room.cloud.del([`seal:slam:${room.cloud.who}`]); told(room); }); } else send({ t: 'slamwipe' }); drawSlam();
  }) }, 'Wipe my answers');
  if (!R.peer.answers) {
    box.replaceChildren(h('div', {}, h('h1', {}, 'Your page is sealed.'),
      h('p', {}, `The moment ${R.peer.name} finishes, both pages open together. No peeking before that.`),
      h('div.row', {}, h('button.primary', { onclick: () => { nudge(); } }, 'Nudge them'), h('button', { onclick: () => show('play') }, 'Play while you wait')), wipe));
    return;
  }
  box.replaceChildren(h('div', {}, h('h1', {}, 'Both pages are open.'),
    R.qs.map((q) => {
      const theirs = str(R.peer.answers[q.id]);
      return h('div.entry', {}, h('h3', {}, q.q),
        h('p', {}, h('b', {}, `${R.peer.name}: `), theirs || 'skipped'), h('p.dim', {}, h('b', {}, 'You: '), R.answers[q.id] || 'skipped'),
        theirs && h('button.plain', { onclick: () => { setReply({ text: `${q.q} — ${theirs}` }); show('chat'); R.ui.input.focus(); } }, 'Tease them about it'));
    }), wipe));
}
function nudge() { post({ kind: 'sys', text: `${R.o.name} is waiting for your slambook page. Impatiently.` }); toast('Nudged'); }
function drawQuestion(box) {
  const i = Math.min(R.step, R.qs.length - 1), q = R.qs[i], last = i === R.qs.length - 1;
  const next = (v) => {
    if (v != null) R.answers[q.id] = v;
    if (R.cloud) try { localStorage.setItem(draftKey(), JSON.stringify(R.answers)); } catch { /* the page still works */ }
    if (!last) { R.step = i + 1; return drawSlam(); }
    R.done = true;
    if (R.cloud) { keepIt('seal:slam', R.answers, null, true); localStorage.removeItem(draftKey()); } else { send({ t: 'slamdone' }); trade(); }
    drawSlam();
  };
  const field = h('textarea', { value: R.answers[q.id] || '', maxLength: 600, 'aria-label': q.q, oninput: (e) => { R.answers[q.id] = e.target.value; } });
  box.replaceChildren(h('div', {}, h('p.dim.small', {}, `${i + 1} of ${R.qs.length}`), h('progress', { max: R.qs.length, value: i }), h('h1', {}, q.q),
    q.type === 'rate'
      ? h('div.rate', {}, Array.from({ length: 10 }, (_, n) => h('button', { className: R.answers[q.id] === String(n + 1) ? 'on' : '', onclick: () => { if (n < 7) toast(pick(ROASTS)); next(String(n + 1)); } }, String(n + 1))))
      : field,
    h('div.row', {}, i > 0 && h('button', { onclick: () => { R.step = i - 1; drawSlam(); } }, 'Back'),
      q.type !== 'rate' && h('button.primary', { onclick: () => next(field.value.trim()) }, last ? 'Seal my page' : 'Next'),
      h('button.plain', { onclick: () => { delete R.answers[q.id]; next(); } }, last && q.type === 'rate' ? 'Skip and seal' : 'Skip'))));
}

// ---------- games ----------
const TICKETS = { truth: 'key', dare: 'dice', flirt: 'lips' };
function drawCard(type) {
  const l = playLevel();
  const mine = (R.o.cards || []).filter((c) => c.type === type).map((c) => ({ ...c, topics: [] }));
  const all = playable([...CARDS.filter((c) => c.type === type), ...mine]);
  if (!all.length) return toast('Nothing left in that deck with these boundaries');
  // Lean towards the level you both chose, and avoid repeats until the deck runs out.
  R.used ||= new Set();
  let pool = all.filter((c) => !R.used.has(c.text));
  if (!pool.length) { all.forEach((c) => R.used.delete(c.text)); pool = all; }
  const top = pool.filter((c) => c.level === l);
  const c = pick(top.length && Math.random() < 0.75 ? top : pool);
  R.used.add(c.text);
  R.draft = { type, text: c.text, level: c.level };
  drawDraft();
  R.ui.draft.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' });
}
// A drawn ticket opens on the table first. Nothing is sent until you say so.
function drawDraft() {
  const d = R.draft;
  for (const b of R.ui.tickets.children) b.classList.toggle('picked', b.dataset.type === d?.type);
  if (!d) return R.ui.draft.replaceChildren();
  const text = h('textarea', { value: d.text, maxLength: 300, rows: 3, 'aria-label': 'Card text, edit it if you like', oninput: () => { d.text = text.value; } });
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
    h(`div.art.${TICKETS[m.type] || 'lips'}`), h('div.tag', {}, `${m.type} · ${m.me ? `you to ${R.peer.name}` : `from ${R.peer.name}`}${m.edited ? ' · edited' : ''}`),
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
  const sealed = h('input', { maxLength: 300, placeholder: 'Ask what you keep not asking', 'aria-label': 'Sealed question' });
  Object.assign(R.ui, { deck: h('p.dim'), draft: h('div'), table: h('div.table'), tot: h('div'),
    tickets: h('div.draw', {}, Object.entries(TICKETS).map(([t, art]) => h('button', { 'data-type': t, onclick: () => drawCard(t) }, h(`span.art.${art}`), t[0].toUpperCase() + t.slice(1)))) });
  const room = R;
  R.games = createGames({ store: R.cloud ? (id, data, ttl) => { if (R === room) keepIt(id, data, ttl, true); } : null, h, me: R.o.role === 'host' ? 'h' : 'g', peerName: () => R.peer.name, live: () => R.live, send: (m) => !!R.link && send(m), post, toast, shower: (...a) => { if (!R?.loading) shower(...a); }, playable, pick, str, rid,
    tell: tellGame, talk: (text) => { setReply({ text }); show('chat'); R.ui.input.focus(); }, room: R.o.room, still: isStill });
  const extra = {
    tot: ['dice', 'This or that', R.ui.tot],
    sealed: ['envelope', 'Sealed question', h('div', {}, h('p.dim', {}, 'They have to break the seal to read it.'),
      h('form.row', { onsubmit: (e) => { e.preventDefault(); const v = sealed.value.trim(); if (v) { post({ kind: 'sealed', text: v }); sealed.value = ''; toast('Sealed and sent'); } } }, h('div.grow', {}, sealed), h('button.primary', {}, 'Seal and send')))],
    cute: ['cherry', 'Am I cute?', h('div', {}, h('p.dim', {}, 'A fair, unbiased question. The No button may be shy.'), h('button.primary', { onclick: () => { post({ kind: 'cute', text: 'Do you think I am cute?' }); toast('Asked. Now act casual.'); } }, 'Ask them'))],
    scan: ['neon', 'Chemistry scanner', h('div', {}, h('p.dim', {}, 'Hold your thumb down. Extremely scientific.'), scanner())],
  };
  const all = { ...Object.fromEntries(Object.entries(GAMES).map(([k, [art, name]]) => [k, [art, name, R.games.box[k]]])), ...extra };
  R.ui.tiles = Object.fromEntries(Object.entries(all).map(([k, [art, name]]) => [k, h('button.tile', { onclick: () => openGame(k) }, h(`span.art.${art}`), h('span', {}, name))]));
  R.ui.views = Object.fromEntries(Object.entries(all).map(([k, [, name, body]]) => [k, h('div.game', { hidden: true }, h('button.plain.back', { onclick: () => openGame(null) }, '← All games'), h('h1', {}, name), body)]));
  R.ui.lobby = h('div', {}, h('h2', {}, 'Truth, dare or flirt'), R.ui.deck, R.ui.tickets, R.ui.draft, R.ui.table, h('h2.more', {}, 'More trouble'), h('div.tiles', {}, Object.values(R.ui.tiles)));
  R.ui.play.replaceChildren(R.ui.lobby, ...Object.values(R.ui.views));
}
function openGame(k) {
  R.game = k;
  R.ui.lobby.hidden = !!k;
  for (const [id, v] of Object.entries(R.ui.views)) v.hidden = id !== k;
  if (k) R.ui.tiles[k].classList.remove('ping');
  R.ui.play.scrollTop = 0;
}
// Something happened in a game they are not looking at: mark its tile and say so.
function tellGame(k, text) {
  if (!R || R.loading) return;
  bell.notify('Your turn');
  if (R.tab === 'play' && R.game === k) return;
  if (!R.ui.tiles[k].classList.contains('ping')) toast(text);
  R.ui.tiles[k].classList.add('ping');
}
function drawPlay() {
  if (!R) return;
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
  const b = h('button.scan', { 'aria-label': 'Hold to scan', onpointerdown: go, onpointerup: stop, onpointerleave: stop, onpointercancel: stop, onkeydown: go, onkeyup: stop, oncontextmenu: (e) => e.preventDefault() }, '💋');
  return b;
}
function drawTot() {
  const g = R.tot;
  const start = () => {
    const all = playable(PAIRS);
    const p = pick(all.filter((x) => x.a !== g?.a)) || all[0];
    R.tot = { id: rid(), a: p.a, b: p.b, level: p.level };
    send({ t: 'tot', id: R.tot.id, a: p.a, b: p.b, level: p.level }); drawPlay();
  };
  const begin = (label) => h('button.primary', { onclick: start, disabled: !R.live }, label);
  if (!g) return h('div', {}, h('p.dim', {}, R.live ? 'You both pick in secret, then it shows together.' : `Needs ${R.peer.name} in the room.`), begin('Start a round'));
  const finished = g.mine != null && g.theirs != null;
  return h('div', {},
    h('div.pair', {}, [g.a, g.b].map((x, i) => h('button', { className: g.mine === i ? 'on' : '', disabled: g.mine != null, onclick: () => {
      g.mine = i; send({ t: 'totvote', id: g.id }); reveal(); drawPlay();
    } }, x))),
    finished
      ? h('div', {}, h('h3', {}, g.line), h('p.dim', {}, `${R.peer.name} picked “${[g.a, g.b][g.theirs]}”. Matched ${R.score[0]} of ${R.score[1]}.`), begin('Next round'))
      : h('p.dim', {}, g.mine == null ? (g.voted ? `${R.peer.name} has picked. Your turn.` : 'Pick one.') : `Waiting for ${R.peer.name} to pick...`));
}
// Choices are exchanged only after both have voted, so nobody can copy.
function reveal() { const g = R.tot; if (g?.mine != null && g.voted && !g.sent) { g.sent = true; send({ t: 'totshow', id: g.id, c: g.mine }); } }

// ---------- chat ----------
function buildChat() {
  const input = R.ui.input = h('textarea', { rows: 1, maxLength: 2000, placeholder: 'Say something risky', 'aria-label': 'Message', oninput: () => {
    if (Date.now() - (R.sentTyping || 0) > 2500) { R.sentTyping = Date.now(); send({ t: 'typing' }); }
  }, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); e.target.form.requestSubmit(); } } });
  const file = h('input', { type: 'file', accept: 'image/*,video/*,audio/*', hidden: true, onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) attach(f); } });
  const mic = R.ui.mic = h('button', { type: 'button', 'aria-label': 'Record a voice note', onclick: record }, '🎤');
  R.ui.tray = h('div.tray', { hidden: true });
  R.ui.fx = h('button.fxchip', { type: 'button', hidden: true, 'aria-label': 'Remove effect', onclick: () => setFx('') });
  R.ui.typing = h('div.typing', { hidden: true, 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const smile = R.ui.smile = h('button', { type: 'button', 'aria-label': 'Emojis, stickers and GIFs', 'aria-expanded': 'false', onclick: () => tray(R.ui.tray.hidden ? 'Emoji' : null) }, '😊');
  R.ui.chat.append(R.ui.log, R.ui.typing, h('div.composer', {}, R.ui.reply, R.ui.fx,
    h('div.tools', {}, smile, h('button', { type: 'button', 'aria-label': 'Send a photo, GIF, video or audio file', onclick: () => file.click() }, '📎'), mic,
      h('select', { 'aria-label': 'Messages disappear after', onchange: (e) => { R.ttl = e.target.value; } }, Object.keys(TTL).map((k) => h('option', { value: k, selected: k === R.ttl }, `⏳ ${ttlName(k)}`))),
      h('button.plain', { type: 'button', onclick: askBurn }, 'Burn all')), R.ui.tray,
    h('form', { onsubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) return; post({ kind: 'text', text: v, ttl: R.ttl, fx: R.fx }); setFx(''); R.sentTyping = 0; input.value = ''; input.focus(); } },
      file, input, h('button.primary', {}, 'Send'))));
  emptyNote();
}
function emptyNote() {
  if (R.loading) return;
  if (!R.msgs.size) R.ui.log.replaceChildren(h('div.empty.dim', {}, h('h3', {}, 'Nobody has said anything yet.'), 'Someone has to go first. Steal a line:', h('div.lines', {}, playable(LINES).sort(() => Math.random() - 0.5).slice(0, 3).map((l) => h('button', { onclick: () => useLine(l.text) }, l.text))), h('p.small', {}, 'Swipe a message to reply. Double-tap for 🔥.')));
  else R.ui.log.querySelector('.empty')?.remove();
}
// Stickers travel as a name only; both phones already have the pictures.
const stickerEl = (id) => { const x = STICKERS[id]; return h(`div.sticker${x.move ? '.moving' : ''}`, {}, h('img', { src: `img/${x.move && !isStill() ? 'a_' : ''}${x.art}.webp`, alt: x.move ? x.text : '', loading: 'lazy', width: 130, height: 130 }), !x.move && h('span', {}, x.text)); };
function tray(tab) {
  const t = R.ui.tray;
  t.hidden = !tab;
  R.ui.smile.setAttribute('aria-expanded', String(!!tab));
  if (!tab) return t.replaceChildren();
  const pack = (move) => h('div.pack', {}, Object.entries(STICKERS).filter(([, x]) => !!x.move === move).map(([id, x]) => h('button', { type: 'button', 'aria-label': x.text, onclick: () => {
    post({ kind: 'sticker', text: id, ttl: R.ttl === 'once' ? 'h1' : R.ttl }); tray(null);
  } }, stickerEl(id))));
  const emoji = () => h('div.emojis', {}, EMOJI.map((e) => h('button', { type: 'button', onclick: () => {
    const i = R.ui.input; i.setRangeText(e, i.selectionStart, i.selectionEnd, 'end');
  } }, e)));
  const effects = () => h('div.levels', {}, Object.entries(EFFECTS).map(([k, [n, about]]) => h('button', { type: 'button', className: (R.fx || '') === k ? 'on' : '', onclick: () => { setFx(k); tray(null); R.ui.input.focus(); } }, n, h('small', {}, about))));
  const lines = () => h('div.levels', {}, playable(LINES).reverse().map((l) => h('button', { type: 'button', onclick: () => useLine(l.text) }, l.text)));
  t.replaceChildren(h('div.row', {}, ['Emoji', 'Stickers', 'GIFs', 'Effects', 'Lines'].map((n) => h('button', { type: 'button', className: n === tab ? 'on' : '', 'aria-pressed': String(n === tab), onclick: () => tray(n) }, n))),
    h('div.shelf', {}, tab === 'Emoji' ? emoji() : tab === 'Effects' ? effects() : tab === 'Lines' ? lines() : pack(tab === 'GIFs'), tab === 'GIFs' && h('p.small.dim', {}, 'To send your own GIF, use 📎.')));
}
const label = (m) => (m.kind === 'sticker' ? `Sticker: ${STICKERS[m.text].text}` : m.text || 'your file');
function setFx(k) {
  R.fx = k;
  R.ui.fx.hidden = !k;
  R.ui.fx.textContent = k ? `${EFFECTS[k][0]} ✕` : '';
}
function useLine(text) { tray(null); R.ui.input.value = text; R.ui.input.focus(); }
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
  if (R.cloud) saveMsg(msg); else pump();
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
  R.msgs.set(m.id, m);
  emptyNote();
  const near = R.ui.log.scrollHeight - R.ui.log.scrollTop - R.ui.log.clientHeight < 140;
  drawMsg(m.id);
  if (R.loading) return;
  R.nodes.get(m.id).classList.add('new');
  if (!m.me && R.typingAt) { R.typingAt = 0; drawHead(); }
  if (m.fx === 'shout' && !m.me) navigator.vibrate?.([60, 40, 60]);
  if (m.kind === 'card') drawTable();
  if (m.me || near) R.ui.log.scrollTop = 1e9;
  if (!m.me && document.hidden) bell.notify('New message');
  if (!m.me && !chatVisible()) { setUnread(R.unread + 1); if (m.kind === 'card') toast(`${R.peer.name} sent you a ${m.type}`); }
}
function remove(id) {
  const m = R.msgs.get(id);
  if (!m) return;
  if (m.url) URL.revokeObjectURL(m.url);
  if (R.viewing === id) { R.viewing = null; dismiss(); }
  R.out.delete(id); R.edits.delete(id); const card = m.kind === 'card'; R.msgs.delete(id); if (card) drawTable(); R.nodes.get(id)?.remove(); R.nodes.delete(id);
  emptyNote();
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
    else { const n = R.nodes.get(m.id)?.querySelector('.left'); if (n) n.textContent = left(m); }
  }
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
    return h('div', {}, h(`div.art.${TICKETS[m.type] || 'lips'}`), h('div.tag', {}, m.type), h('div.txt', {}, m.text),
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
function drawMsg(id) {
  const m = R.msgs.get(id);
  if (!m) return;
  const sys = m.kind === 'sys';
  const node = h(`div.msg${sys ? '.sys' : m.me ? '.me' : ''}${m.kind === 'sticker' ? '.bare' : ''}${['card', 'sealed', 'cute'].includes(m.kind) ? '.special' : ''}${jumbo(m) ? '.jumbo' : ''}${m.fx ? `.fx-${m.fx}` : ''}`, {},
    m.reply && !sys && h('div.ref', {}, m.reply), sys ? h('div', {}, m.text) : bodyOf(m),
    (m.react || m.theirReact) && h('div.react', {}, [...new Set([m.react, m.theirReact].filter(Boolean))].map((e) => h('span', {}, e)), m.react && m.react === m.theirReact && h('small', {}, '2')),
    !sys && h('div.meta', {}, h('span.left', { title: 'Time until it disappears' }, left(m)), m.me && h('span.tick', {}, tick(m)), m.edited && h('span', {}, 'edited'),
      m.me && !m.mime && h('button.plain.quick', { onclick: () => unsend(m) }, 'Unsend'), editable(m) && h('button.plain.quick', { onclick: () => editMsg(m) }, 'Edit'), h('button.plain.add', { 'aria-label': 'React', onclick: () => reactBar(m) }, '☺'), h('button.plain', { 'aria-label': 'Message options', onclick: () => options(m) }, '•••')));
  if (!sys) gestures(node, m);
  const old = R.nodes.get(id);
  if (old) old.replaceWith(node); else R.ui.log.append(node);
  R.nodes.set(id, node);
}
const QUICK = ['🔥', '😈', '💋', '🥵', '😂', '❤️'];
function react(m, e) {
  m.react = m.react === e ? '' : e;
  if (R.cloud) keepIt(`r:${m.id}`, { e: m.react }, secs(m), !!m.react); else send({ t: 'react', id: m.id, e: m.react });
  drawMsg(m.id);
  if (['💋', '🔥', '😈'].includes(m.react)) { const b = R.nodes.get(m.id).getBoundingClientRect(); shower(b.left + b.width / 2, b.top, 12); }
}
// The little bar of reactions that opens on the message itself.
function reactBar(m) {
  const node = R.nodes.get(m.id), was = node?.querySelector('.bar');
  R.ui.log.querySelectorAll('.bar').forEach((b) => b.remove());
  if (!node || was) return;
  node.append(h('div.bar', {}, QUICK.map((e) => h('button', { 'aria-label': `React ${e}`, className: m.react === e ? 'on' : '', onclick: () => react(m, e) }, e)),
    h('button', { 'aria-label': 'More reactions', onclick: () => options(m) }, '＋')));
  node.querySelector('.bar').scrollIntoView({ block: 'nearest' });
}
const secret = (m) => m.ttl === 'once' || (m.kind === 'sealed' && !m.me && !m.clear) || tooSpicy(m) || (m.fx === 'whisper' && !m.me && !m.clear);
// Swipe right to reply, double-tap for a quick 🔥, long-press to react.
function gestures(node, m) {
  let x0, y0, dx = 0, on = false, tap = 0;
  const reset = () => { node.style.transform = ''; node.classList.remove('sliding', 'armed'); on = false; dx = 0; x0 = null; };
  node.addEventListener('pointerdown', (e) => { if (e.target.closest('button, canvas, audio, video, a')) return; x0 = e.clientX; y0 = e.clientY; });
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
    if (still_) { if (Date.now() - tap < 320) { tap = 0; react(m, '🔥'); } else tap = Date.now(); }
  });
  node.addEventListener('pointercancel', reset);
  node.addEventListener('contextmenu', (e) => { if (e.pointerType === 'mouse' || e.target.closest('button, img, video')) return; e.preventDefault(); reset(); reactBar(m); });
}
function options(m) {
  const hidden = secret(m);
  sheet(h('h3', {}, 'React'), h('div.emojis', {}, EMOJI.slice(0, 40).map((e) => h('button', { onclick: () => { dismiss(); react(m, e); } }, e))),
    h('div.menu', {}, !hidden && m.kind === 'text' && navigator.clipboard && h('button', { onclick: async () => { dismiss(); try { await navigator.clipboard.writeText(m.text); toast('Copied'); } catch { toast('Could not copy'); } } }, 'Copy'),
      !hidden && h('button', { onclick: () => { setReply({ text: label(m) }); dismiss(); R.ui.input.focus(); } }, 'Reply'),
      editable(m) && h('button', { onclick: () => editMsg(m) }, 'Edit'),
      h('button', { onclick: () => { dismiss(); unsend(m); } }, m.me ? 'Unsend on both phones' : 'Delete on both phones')), closeBtn());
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
    clearTimeout(limit); off(); room.rec = null; room.ui.mic.textContent = '🎤'; room.ui.mic.className = '';
    const b = new Blob(parts, { type: (rec.mimeType || 'audio/webm').split(';')[0] });
    if (!drop && R === room && b.size) post({ kind: 'file', text: '', ttl: R.ttl }, b);
  };
  room.rec = { stop: (x) => { drop = !!x; if (rec.state === 'recording') rec.stop(); } };
  rec.start();
  room.ui.mic.textContent = '⏹'; room.ui.mic.className = 'primary';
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
    if (!['typing', 'tot', 'totvote', 'totshow', 'call', 'guess', 'owe', 'm1', 'm2', 'spin', 'touch'].includes(m.t)) return;
  }
  if (R.games.receive(m)) return;
  const mine = R.msgs.get(m.id);
  switch (m.t) {
    case 'hello':
      R.peer.name = str(m.name, 30) || R.peer.name;
      R.peer.done = !!m.done;
      if (!R.peer.done) R.peer.answers = null;
      if (R.o.role === 'guest' && Array.isArray(m.qs)) {
        const qs = [...QUESTIONS, ...customQs(m.qs)];
        if (qs.length !== R.qs.length) { R.qs = qs; }
      }
      if (friends.find(R.o.room)) friends.save(R.o, R.peer.name); // keeps the name fresh and this chat on top
      setPrefs(m); trade();
      // Do not yank the keyboard away from someone mid-answer.
      if (R.done || !R.ui.slam.contains(document.activeElement)) drawSlam();
      break;
    case 'prefs': setPrefs(m); break;
    case 'slamdone': R.peer.done = true; trade(); if (R.done) drawSlam(); else toast(`${R.peer.name} sealed their page. Your turn.`); break;
    case 'slam': if (m.a && typeof m.a === 'object') { const first = !R.peer.answers; R.peer.done = true; R.peer.answers = m.a; if (R.done) { drawSlam(); if (first) shower(); } } break;
    case 'slamwipe': R.peer.done = false; R.peer.answers = null; if (R.done) drawSlam(); break;
    case 'typing': R.typingAt = Date.now() + 3500; drawHead(); break;
    case 'msg': incoming(JSON.parse(m.m)); break;
    case 'chunk': chunk(m); break;
    case 'ack': { const x = R.out.get(m.id); R.out.delete(m.id); if (x) { x.acked = true; const n = R.nodes.get(m.id)?.querySelector('.left + span'); if (n) n.textContent = 'delivered'; } break; }
    case 'del': R.inbound.delete(m.id); R.seen.add(m.id); remove(m.id); break;
    case 'burn': burn(); toast(`${R.peer.name} burned the chat`); break;
    case 'react': if (mine) { mine.theirReact = str(m.e, 16); drawMsg(m.id); if (mine.theirReact) { bell.notify('New reaction'); if (['💋', '🔥', '😈'].includes(mine.theirReact)) shower(); } } break;
    // Each person can change only their own words.
    case 'edit': if (mine && !mine.me && ['text', 'card', 'sealed'].includes(mine.kind) && mine.ttl !== 'once' && str(m.text)) { mine.text = str(m.text); mine.edited = true; drawMsg(m.id); drawTable(); } break;
    case 'cuteyes': if (mine?.kind === 'cute') { mine.yes = true; drawMsg(m.id); shower(); toast('They said yes. Of course they did.'); } break;
    case 'tot': if (lvl(m.level) <= R.level) { R.tot = { id: str(m.id, 40), a: str(m.a, 80), b: str(m.b, 80) }; drawPlay(); tellGame('tot', `${R.peer.name} started This or that`); } break;
    case 'totvote': if (R.tot?.id === m.id) { R.tot.voted = true; reveal(); drawPlay(); } break;
    case 'totshow': if (R.tot?.id === m.id && R.tot.mine != null && R.tot.theirs == null) {
      const g = R.tot, same = (g.theirs = m.c ? 1 : 0) === g.mine;
      g.line = pick(same ? MATCH : CLASH); R.score[0] += same; R.score[1]++; drawPlay();
    } break;
    case 'call': if (m.s === 'ring' && modal.open && !R.viewing) dismiss(); if (m.s === 'ring') bell.notify('Someone is calling'); R.call.receive(m); break;
    case 'friend': onFriend(m); break;
    case 'bye': burn(); R.call.end(null, false); R.games.forget(); R.peer.done = false; R.peer.answers = null; drawSlam(); toast(`${R.peer.name} left and burned the chat`); break;
  }
}
// Only known kinds, sizes and names get through, whoever sent them.
function clean(x) {
  const m = { id: str(x.id, 40), kind: ['text', 'file', 'card', 'sealed', 'cute', 'sticker', 'sys'].includes(x.kind) ? x.kind : 'text', text: str(x.text), reply: str(x.reply, 800),
    ttl: Object.hasOwn(TTL, x.ttl) ? x.ttl : 'h1', type: ['truth', 'dare', 'flirt'].includes(x.type) ? x.type : '', level: lvl(x.level), fx: x.fx && Object.hasOwn(EFFECTS, x.fx) ? x.fx : '', me: false, at: Date.now() };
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
    h('div.block', {}, h('h2', {}, 'My cards'), d.cards.map((c, i) => h('div.item', {}, h('div', {}, c.text, h('div.small.dim', {}, `${c.type}, ${LEVELS[c.level].name}`)), del(d.cards, i))),
      h('form', { onsubmit: (e) => { const f = formData(e); d.cards.push({ text: f.text, type: f.type, level: +f.level }); save(); } },
        h('label', {}, 'Card', h('input', { name: 'text', required: true, maxLength: 300 })),
        h('div.row', {}, h('label.grow', {}, 'Type', h('select', { name: 'type' }, ['truth', 'dare', 'flirt'].map((t) => h('option', { value: t }, t)))),
          h('label.grow', {}, 'Level', h('select', { name: 'level' }, LEVELS.map((l, i) => h('option', { value: i }, l.name))))),
        h('button', {}, 'Add card'))),
    h('div.block', {}, h('h2', {}, 'Questions for every room'), d.questions.map((q, i) => h('div.item', {}, h('div', {}, q), del(d.questions, i))),
      h('form', { onsubmit: (e) => { d.questions.push(formData(e).q); save(); } }, h('label', {}, 'Question', h('input', { name: 'q', required: true, maxLength: 200 })), h('button', {}, 'Add question'))),
    h('div.block', {}, h('h2', {}, 'My slambook page'), h('p.dim', {}, 'Filled in ahead of time. It stays sealed until they finish theirs.'),
      h('form', { onsubmit: async (e) => { d.answers = Object.fromEntries(Object.entries(formData(e)).filter(([, x]) => x)); await v.save(); toast('Saved'); } },
        QUESTIONS.map((q) => h('label', {}, q.q, h('input', { name: q.id, maxLength: 600, value: d.answers[q.id] || '' }))), h('button.primary', {}, 'Save my page')))));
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
addEventListener('beforeunload', (e) => { if (R?.cloud ? R.sync.pending() : R?.msgs.size) e.preventDefault(); });
const social = createSocial({ app, hero, secret: holdForStudio, openChat: openPerson, pickTheme, bellBtn, installBtn, oldRooms: () => savedRooms('Your saved rooms'), inRoom: () => R?.person?.username,
  go: (u) => { const want = u ? `#@${u}` : ''; if (location.hash === want) route(); else location.hash = want; }, land: () => route(),
  onPeople: (list) => {
    if (!R?.person) return;
    const p = list.find((x) => x.username === R.person.username);
    if (!p?.friends) { const n = R.peer.name; location.hash = ''; return toast(`${n} is no longer connected with you`); }
    const was = JSON.stringify([R.person.mine, R.person.note, R.person.bio, R.person.look]);
    R.person = p; R.peer.name = nameOf(p); drawHead();
    if (was !== JSON.stringify([p.mine, p.note, p.bio, p.look])) drawUs();
  } });
cloud.whenSignedOut(async () => { if (!cloud.me) return; await cloud.logout(false); social.reset(); clearHash(); route(); toast('You were logged out'); });
if (await cloud.resume()) { setTheme(localStorage.getItem('dark.look') || theme()); if (bell.allowed()) cloud.registerDevice(); }
route(true);
