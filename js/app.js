import { Link, rid } from './net.js';
import * as vault from './vault.js';
import { LEVELS, TOPICS, QUESTIONS, ROASTS, CARDS, PAIRS, MATCH, CLASH, METER, DODGES } from './decks.js';

// ---------- helpers ----------
const $ = (s) => document.querySelector(s);
// Everything a partner sends is placed as text, never as HTML.
function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name);
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const lvl = (v) => Math.min(4, Math.max(0, Math.trunc(Number(v)) || 0));
let toastTimer;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2600);
}
const modal = $('#modal');
let onModalClose = null;
// The browser's close event arrives late, so clean up right away and ignore it if a new sheet is already open.
function dismiss() {
  if (modal.open) modal.close();
  modal.replaceChildren();
  const f = onModalClose; onModalClose = null; f?.();
}
modal.addEventListener('close', () => { if (!modal.open) dismiss(); });
modal.addEventListener('click', (e) => { if (e.target === modal) dismiss(); });
function sheet(...kids) { dismiss(); modal.replaceChildren(...kids.flat().filter(Boolean)); modal.showModal(); }
const closeBtn = (text = 'Close') => h('button.plain.wide', { onclick: () => dismiss() }, text);
function confirmBox(title, text, yes, fn) {
  sheet(h('h2', {}, title), h('p', {}, text),
    h('div.row', {}, h('button.primary', { onclick: () => { dismiss(); fn(); } }, yes), h('button', { onclick: () => dismiss() }, 'Cancel')));
}

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  $('meta[name=theme-color]').content = t === 'club' ? '#1c0a10' : '#f6efdd';
}
const theme = () => document.documentElement.dataset.theme;
const themeBtn = () => {
  const b = h('button.plain', { onclick: () => { setTheme(theme() === 'club' ? 'diary' : 'club'); label(); } });
  const label = () => { b.textContent = theme() === 'club' ? 'Switch to diary' : 'Switch to dark club'; };
  label();
  return b;
};

const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
const roomUrl = (r) => `${location.href.split('#')[0]}#r=${pack({ r: r.room, n: r.host, i: r.intro || '', t: r.theme })}`;
function readInvite() {
  try {
    const o = unpack(location.hash.slice(3));
    if (!/^[a-z0-9]{8,32}$/.test(o.r)) return null;
    return { room: o.r, host: str(o.n, 30) || 'Someone', intro: str(o.i, 200), theme: o.t === 'diary' ? 'diary' : 'club' };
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
const formData = (e) => { e.preventDefault(); return Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, String(v).trim()])); };

function home() {
  setTheme(theme());
  app.replaceChildren(h('div.gate', {},
    h('h1', {}, 'A secret room for two.'),
    h('p.dim', {}, 'Open a room, send the link, keep the PIN between you. Chats are never saved.'),
    h('form.sheet', { onsubmit: (e) => {
      const f = formData(e);
      enter({ role: 'host', room: rid(16), host: f.name, name: f.name, pin: f.pin, intro: f.intro, theme: theme(), fresh: true });
    } },
      nameField(), pinField({ placeholder: '4 characters or more' }),
      h('label', {}, 'A teasing first line (optional)', h('input', { name: 'intro', maxLength: 200, placeholder: 'I dare you to be honest.' })),
      adultCheck(), h('button.primary.wide', {}, 'Open my room')),
    h('div.foot', {}, themeBtn())));
}

function gate(inv, error, name = '') {
  setTheme(inv.theme);
  app.replaceChildren(h('div.gate', {},
    h('h1', {}, `You're invited to ${inv.host}'s secret slambook.`),
    inv.intro && h('p.quote', {}, `“${inv.intro}”`),
    h('form.sheet', { onsubmit: (e) => { const f = formData(e); enter({ ...inv, role: 'guest', name: f.name, pin: f.pin, theme: theme() }); } },
      error && h('p.err', {}, error), nameField(name), pinField({ placeholder: `Ask ${inv.host} nicely` }), adultCheck(),
      h('button.primary.wide', {}, 'Let me in')),
    h('div.foot', {}, themeBtn(), h('button.plain', { onclick: () => { history.replaceState(null, '', location.pathname + location.search); home(); } }, 'Start my own room'))));
}

// ---------- room ----------
const TTL = { m5: ['5 minutes', 3e5], h1: ['1 hour', 36e5], h24: ['24 hours', 864e5], once: ['After viewing', 0], keep: ['When we leave', 0] };
const MAX_FILE = 30 * 1024 * 1024;
const SESSION = 'slam.room';
let R = null; // the open room; lives in memory only

const customQs = (list) => (Array.isArray(list) ? list : []).slice(0, 30).map((q, i) => ({ id: `c${i}`, q: str(q, 200) })).filter((q) => q.q);

function enter(o) {
  // Room name and PIN survive a refresh in this tab. Chats and answers do not.
  o.cid ||= rid(20);
  sessionStorage.setItem(SESSION, JSON.stringify({ ...o, fresh: false }));
  const known = o.answers || {};
  R = {
    o, tab: 'slam', level: 1, block: [], ttl: 'h1', reply: null, unread: 0, step: 0,
    qs: [...QUESTIONS, ...customQs(o.questions)], answers: { ...known }, done: false,
    peer: { name: o.role === 'guest' ? o.host : 'Your guest', level: null, block: [], done: false, answers: null },
    msgs: new Map(), nodes: new Map(), seen: new Set(), inbound: new Map(), out: new Map(), dels: new Set(), burn: false,
    tot: null, score: [0, 0], live: false, typingAt: 0,
  };
  if (o.role === 'host' && R.qs.every((q) => R.answers[q.id])) R.done = true;
  setTheme(o.theme);
  buildRoom();
  R.link = new Link({
    role: o.role, room: o.room, pin: o.pin, cid: o.cid,
    on: {
      status: (s) => { R.live = s === 'live'; R.state = s; drawHead(); if (R.tab === 'play') drawPlay(); },
      ready: ({ newPeer }) => {
        if (newPeer) { R.out.clear(); R.dels.clear(); R.burn = false; R.peer.done = false; R.peer.answers = null; R.tot = null; }
        hello();
        if (R.burn) { R.burn = false; send({ t: 'burn' }); }
        for (const id of R.dels) send({ t: 'del', id });
        R.dels.clear();
        for (const m of R.out.values()) m.sending = false;
        pump();
      },
      data: (m) => { try { receive(m); } catch (e) { console.warn('ignored a bad message', e); } },
      reject: (why) => {
        const name = R.o.name, inv = R.o;
        closeRoom();
        gate(inv, { badpin: 'Wrong PIN. Try again.', locked: 'Too many wrong PINs. Wait a minute.', full: 'This room already has two people in it.' }[why], name);
      },
    },
  });
  R.link.start();
  R.sweep = setInterval(sweep, 1000);
  if (o.role === 'host' && o.fresh) invite();
}

const send = (m) => R.link.send(m);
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
  for (const m of R.msgs.values()) if (m.url) URL.revokeObjectURL(m.url);
  R.link.stop();
  if (modal.open) dismiss();
  sessionStorage.removeItem(SESSION);
  R = null;
}
function leave() {
  confirmBox('Leave the room?', R.live ? 'This wipes the chat and answers on both phones.' : 'This wipes everything here. They are offline, so their copy goes when its timer ends or they close the page.', 'Leave and burn', () => {
    send({ t: 'bye' });
    setTimeout(() => { closeRoom(); history.replaceState(null, '', location.pathname + location.search); home(); }, R.live ? 300 : 0);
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
    who: h('div.who'), level: h('button', { onclick: boundaries }),
    slam: h('section.pane.scroll', { 'aria-label': 'Slambook' }), play: h('section.pane.scroll', { 'aria-label': 'Play' }),
    chat: h('section.pane.chat', { 'aria-label': 'Chat' }), log: h('div.log'), reply: h('div.replying'),
    badge: h('span.badge', { hidden: true }),
    tabs: h('nav.tabs', { role: 'tablist' }, tab('slam', 'Slambook'), tab('play', 'Play'), tab('chat', 'Chat')),
  };
  R.ui.tabs.lastChild.append(R.ui.badge);
  app.replaceChildren(h('div.room', {},
    h('header.head', {}, R.ui.who, R.ui.level, h('button', { onclick: menu }, 'Menu')),
    h('div.body', {}, R.ui.slam, R.ui.play, R.ui.chat), R.ui.tabs));
  buildChat(); drawHead(); drawSlam(); drawPlay(); show('slam');
}
function show(id) {
  R.tab = id;
  for (const p of ['slam', 'play', 'chat']) {
    R.ui[p].style.display = p === id ? '' : 'none';
    R.ui.tabs.querySelector(`.t-${p}`).setAttribute('aria-selected', p === id);
  }
  if (id === 'chat') { R.unread = 0; R.ui.badge.hidden = true; R.ui.log.scrollTop = 1e9; }
}
const chatVisible = () => !document.hidden && (R.tab === 'chat' || matchMedia('(min-width:900px)').matches);
function drawHead() {
  if (!R) return;
  const text = R.live ? (R.typingAt > Date.now() ? 'typing...' : 'here with you') : R.state === 'offline' ? 'connecting...' : 'not here right now';
  R.ui.who.replaceChildren(h('b', {}, R.peer.name), h(`span.state.small.dim${R.live ? '.live' : ''}`, {}, text));
  R.ui.level.textContent = LEVELS[playLevel()].name;
}
function menu() {
  const go = (label, fn) => h('button', { onclick: () => { dismiss(); fn(); } }, label);
  sheet(h('h2', {}, 'Menu'), h('div.menu', {},
    R.o.role === 'host' && go('Invite link and PIN', invite), go('Boundaries', boundaries),
    go(theme() === 'club' ? 'Switch to diary' : 'Switch to dark club', () => setTheme(theme() === 'club' ? 'diary' : 'club')),
    go('Burn the chat on both phones', askBurn), go('Leave room', leave)),
  h('p.small.dim', {}, 'Only two people fit in a room. Timers cannot stop a screenshot.'), closeBtn());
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
      send({ t: 'prefs', level: R.level, block: R.block });
      dismiss(); drawHead(); drawPlay(); R.nodes.forEach((_, id) => drawMsg(id));
      toast(`Playing at ${LEVELS[playLevel()].name}`);
    } }, 'Save'), closeBtn('Cancel'));
}

// ---------- slambook ----------
function drawSlam() {
  const box = R.ui.slam;
  if (!R.done) return drawQuestion(box);
  const wipe = h('button.plain', { onclick: () => confirmBox('Wipe your answers?', 'They disappear from both phones.', 'Wipe', () => {
    R.done = false; R.answers = {}; R.step = 0; send({ t: 'slamwipe' }); drawSlam();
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
    if (!last) { R.step = i + 1; return drawSlam(); }
    R.done = true; send({ t: 'slamdone' }); trade(); drawSlam();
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
function drawPlay() {
  if (!R) return;
  const l = playLevel();
  const draw = (type) => {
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
    post({ kind: 'card', text: c.text, type, level: c.level }); show('chat');
  };
  const sealed = h('input', { maxLength: 300, placeholder: 'Ask the thing you keep not asking', 'aria-label': 'Sealed question' });
  R.ui.play.replaceChildren(
    h('div.block', {}, h('h2', {}, 'Truth, dare or flirt'), h('p.dim', {}, `A card goes straight to ${R.peer.name}. Playing at ${LEVELS[l].name}.`),
      h('div.draw', {}, ['truth', 'dare', 'flirt'].map((t) => h('button', { onclick: () => draw(t) }, t[0].toUpperCase() + t.slice(1))))),
    h('div.block', {}, h('h2', {}, 'This or that'), drawTot()),
    h('div.block', {}, h('h2', {}, 'Sealed question'), h('p.dim', {}, 'They have to break the seal to read it.'),
      h('form.row', { onsubmit: (e) => { e.preventDefault(); const v = sealed.value.trim(); if (v) { post({ kind: 'sealed', text: v }); show('chat'); drawPlay(); } } }, h('div.grow', {}, sealed), h('button.primary', {}, 'Seal and send'))),
    h('div.block', {}, h('h2', {}, 'Am I cute?'), h('p.dim', {}, 'A fair, unbiased question. The No button may be shy.'), h('button', { onclick: () => { post({ kind: 'cute', text: 'Do you think I am cute?' }); show('chat'); } }, 'Ask them')),
    h('div.block', {}, h('h2', {}, 'Chemistry scanner'), h('p.dim', {}, 'Hold your thumb down. Extremely scientific.'), scanner()));
}
function scanner() {
  let t;
  const stop = () => { clearTimeout(t); b.classList.remove('busy'); };
  const go = (e) => {
    if (e.type === 'keydown' && (e.repeat || !['Enter', ' '].includes(e.key))) return;
    stop(); b.classList.add('busy');
    t = setTimeout(() => { stop(); const r = pick(METER); toast(r); post({ kind: 'sys', text: `Chemistry scan: ${r}` }); }, 2200);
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
  R.ui.chat.append(R.ui.log, h('div.composer', {}, R.ui.reply,
    h('div.tools', {}, h('label.check', {}, 'Disappears', h('select', { onchange: (e) => { R.ttl = e.target.value; } }, Object.entries(TTL).map(([k, [n]]) => h('option', { value: k, selected: k === R.ttl }, n)))),
      h('button.plain', { type: 'button', onclick: askBurn }, 'Burn everything')),
    h('form', { onsubmit: (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) return; post({ kind: 'text', text: v, ttl: R.ttl }); input.value = ''; input.focus(); } },
      file, h('button', { type: 'button', 'aria-label': 'Send a photo, video or audio file', onclick: () => file.click() }, '📎'), mic, input, h('button.primary', {}, 'Send'))));
  emptyNote();
}
function emptyNote() {
  if (!R.msgs.size) R.ui.log.replaceChildren(h('div.empty.dim', {}, h('h3', {}, 'Nobody has said anything yet.'), 'Someone has to go first. Messages vanish after an hour unless you change it.'));
  else R.ui.log.querySelector('.empty')?.remove();
}
function setReply(r) {
  R.reply = r;
  R.ui.reply.replaceChildren(...(r ? [h('div.ref', {}, r.text), h('button.plain', { type: 'button', 'aria-label': 'Cancel reply', onclick: () => setReply(null) }, '✕')] : []));
}
const askBurn = () => confirmBox('Burn the whole chat?', 'Every message, photo and voice note is wiped on both phones.', 'Burn it', () => {
  if (!send({ t: 'burn' })) { R.burn = true; toast('Burned here. Theirs burns when they are back.'); } else toast('Gone.');
  burn();
});
function burn() { R.out.clear(); R.inbound.clear(); [...R.msgs.keys()].forEach(remove); setReply(null); }

function post(m, blob) {
  const msg = { id: rid(), ttl: m.ttl || 'h1', reply: R.reply?.text, ...m, me: true, at: Date.now() };
  if (blob) { msg.blob = blob; msg.mime = blob.type; msg.size = blob.size; msg.url = URL.createObjectURL(blob); }
  setReply(null);
  R.out.set(msg.id, msg);
  add(msg);
  pump();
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
      const { id, kind, text, ttl, reply, type, level, mime, size } = m;
      send({ t: 'msg', m: JSON.stringify({ id, kind, text, ttl, reply, type, level, mime, size }) });
      if (m.blob && !(await room.link.sendFile(id, m.blob))) { m.sending = false; if (room.live) room.again = true; }
    }
  } while (R === room && room.again && room.live);
  room.pumping = false;
}

function add(m) {
  if (TTL[m.ttl][1]) m.dies = Date.now() + TTL[m.ttl][1];
  R.msgs.set(m.id, m);
  emptyNote();
  const near = R.ui.log.scrollHeight - R.ui.log.scrollTop - R.ui.log.clientHeight < 140;
  drawMsg(m.id);
  if (m.me || near) R.ui.log.scrollTop = 1e9;
  if (!m.me && !chatVisible()) { R.unread++; R.ui.badge.textContent = R.unread; R.ui.badge.hidden = false; }
}
function remove(id) {
  const m = R.msgs.get(id);
  if (!m) return;
  if (m.url) URL.revokeObjectURL(m.url);
  if (R.viewing === id) { R.viewing = null; dismiss(); }
  R.out.delete(id); R.msgs.delete(id); R.nodes.get(id)?.remove(); R.nodes.delete(id);
  emptyNote();
}
function removeBoth(id) { remove(id); if (!send({ t: 'del', id })) R.dels.add(id); }
const left = (m) => {
  if (m.ttl === 'once') return 'view once';
  if (!m.dies) return '';
  const s = Math.max(0, Math.round((m.dies - Date.now()) / 1000));
  return s >= 3600 ? `${Math.ceil(s / 3600)}h left` : s >= 60 ? `${Math.ceil(s / 60)}m left` : `${s}s left`;
};
function sweep() {
  if (!R) return;
  for (const m of [...R.msgs.values()]) {
    if (m.dies && m.dies <= Date.now()) remove(m.id);
    else { const n = R.nodes.get(m.id)?.querySelector('.left'); if (n) n.textContent = left(m); }
  }
  if (R.typingAt && R.typingAt < Date.now()) { R.typingAt = 0; drawHead(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && R) { sweep(); if (chatVisible()) { R.unread = 0; R.ui.badge.hidden = true; } } });

function mediaEl(m) {
  const kind = m.mime.split('/')[0];
  if (kind === 'image') return h('img.media', { src: m.url, alt: 'Photo' });
  return h(`${kind}.media`, { src: m.url, controls: true, playsInline: true, preload: 'metadata' });
}
function viewOnce(m) {
  const body = m.url ? mediaEl(m) : h('p.quote', {}, m.text);
  sheet(h('p.tag', {}, 'One look. It is gone when you close this.'), body, closeBtn('Done looking'));
  R.viewing = m.id;
  onModalClose = () => { if (R?.viewing === m.id) { R.viewing = null; removeBoth(m.id); } };
}
function bodyOf(m) {
  const them = !m.me;
  if (m.mime && !m.url) return h('div.dim', {}, `Receiving... ${m.got || 0}%`);
  if (m.ttl === 'once') return them ? h('button', { onclick: () => viewOnce(m) }, 'Tap to view once') : h('div.dim', {}, m.mime ? 'View-once file' : 'View-once message');
  if (m.mime) {
    const el = mediaEl(m);
    if (m.mime.startsWith('audio/') || m.clear) return el;
    el.controls = false;
    return h('div.veil', {}, el, h('button', { onclick: () => { m.clear = true; drawMsg(m.id); } }, 'Tap to see'));
  }
  if (m.kind === 'card') {
    if (them && m.level > R.level) return h('div.dim', {}, 'A card above your boundary was hidden.');
    return h('div', {}, h('div.tag', {}, m.type), h('div.txt', {}, m.text),
      them && h('div.row', {}, h('button.primary', { onclick: () => { setReply({ text: m.text }); show('chat'); R.ui.input.focus(); } }, 'Answer'), h('button', { onclick: () => post({ kind: 'sys', text: `${R.o.name} skipped a card. No questions asked.` }) }, 'Skip')));
  }
  if (m.kind === 'sealed') {
    if (them && !m.clear) return h('div', {}, h('div.tag', {}, 'Sealed question'), h('button.primary', { onclick: () => { m.clear = true; drawMsg(m.id); } }, 'Break the seal'));
    return h('div', {}, h('div.tag', {}, 'Sealed question'), h('div.txt', {}, m.text));
  }
  if (m.kind === 'cute') return h('div', {}, h('div.txt', {}, m.text), m.yes ? h('div.tag', {}, 'Answer: yes. Obviously.') : them && dodge(m));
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
  const yes = () => { m.yes = true; send({ t: 'cuteyes', id: m.id }); drawMsg(m.id); };
  no.addEventListener('pointerdown', run);
  no.addEventListener('keydown', (e) => { if (['Enter', ' '].includes(e.key)) run(e); });
  return h('div.dodge', {}, h('button.primary', { onclick: yes }, 'Yes'), no);
}
function drawMsg(id) {
  const m = R.msgs.get(id);
  if (!m) return;
  const sys = m.kind === 'sys';
  const node = h(`div.msg${sys ? '.sys' : m.me ? '.me' : ''}${['card', 'sealed', 'cute'].includes(m.kind) ? '.special' : ''}`, {},
    m.reply && !sys && h('div.ref', {}, m.reply), sys ? h('div', {}, m.text) : bodyOf(m),
    m.react && h('div.react', {}, m.react),
    !sys && h('div.meta', {}, h('span.left', {}, left(m)), m.me && h('span', {}, m.acked ? 'delivered' : 'waiting'), h('button.plain', { 'aria-label': 'Message options', onclick: () => options(m) }, '•••')));
  const old = R.nodes.get(id);
  if (old) old.replaceWith(node); else R.ui.log.append(node);
  R.nodes.set(id, node);
}
function options(m) {
  const hidden = m.ttl === 'once' || (m.kind === 'sealed' && !m.me && !m.clear) || (m.kind === 'card' && !m.me && m.level > R.level);
  sheet(h('div.emoji', {}, ['😏', '🔥', '😂', '🙈', '💋'].map((e) => h('button', { onclick: () => { m.react = m.react === e ? '' : e; send({ t: 'react', id: m.id, e: m.react }); drawMsg(m.id); dismiss(); } }, e))),
    h('div.menu', {}, !hidden && h('button', { onclick: () => { setReply({ text: m.text || 'your file' }); dismiss(); R.ui.input.focus(); } }, 'Reply'),
      h('button', { onclick: () => { dismiss(); removeBoth(m.id); } }, 'Delete on both phones')), closeBtn());
}

async function attach(f) {
  let blob = f;
  const kind = f.type.split('/')[0];
  if (!['image', 'video', 'audio'].includes(kind)) return toast('Photos, videos and audio only');
  if (kind === 'image') {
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
  if (blob.size > MAX_FILE) return toast('Too big. Keep it under 30 MB.');
  if (R) post({ kind: 'file', text: '', ttl: R.ttl }, blob);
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
      setPrefs(m); trade();
      // Do not yank the keyboard away from someone mid-answer.
      if (R.done || !R.ui.slam.contains(document.activeElement)) drawSlam();
      break;
    case 'prefs': setPrefs(m); break;
    case 'slamdone': R.peer.done = true; trade(); if (R.done) drawSlam(); else toast(`${R.peer.name} sealed their page. Your turn.`); break;
    case 'slam': if (m.a && typeof m.a === 'object') { R.peer.done = true; R.peer.answers = m.a; if (R.done) drawSlam(); } break;
    case 'slamwipe': R.peer.done = false; R.peer.answers = null; if (R.done) drawSlam(); break;
    case 'typing': R.typingAt = Date.now() + 3500; drawHead(); break;
    case 'msg': incoming(JSON.parse(m.m)); break;
    case 'chunk': chunk(m); break;
    case 'ack': { const x = R.out.get(m.id); R.out.delete(m.id); if (x) { x.acked = true; const n = R.nodes.get(m.id)?.querySelector('.left + span'); if (n) n.textContent = 'delivered'; } break; }
    case 'del': R.inbound.delete(m.id); R.seen.add(m.id); remove(m.id); break;
    case 'burn': burn(); toast(`${R.peer.name} burned the chat`); break;
    case 'react': if (mine) { mine.react = str(m.e, 8); drawMsg(m.id); } break;
    case 'cuteyes': if (mine?.kind === 'cute') { mine.yes = true; drawMsg(m.id); toast('They said yes. Of course they did.'); } break;
    case 'tot': if (lvl(m.level) <= R.level) { R.tot = { id: str(m.id, 40), a: str(m.a, 80), b: str(m.b, 80) }; drawPlay(); if (R.tab !== 'play') toast(`${R.peer.name} started This or That`); } break;
    case 'totvote': if (R.tot?.id === m.id) { R.tot.voted = true; reveal(); drawPlay(); } break;
    case 'totshow': if (R.tot?.id === m.id && R.tot.mine != null && R.tot.theirs == null) {
      const g = R.tot, same = (g.theirs = m.c ? 1 : 0) === g.mine;
      g.line = pick(same ? MATCH : CLASH); R.score[0] += same; R.score[1]++; drawPlay();
    } break;
    case 'bye': burn(); R.peer.done = false; R.peer.answers = null; drawSlam(); toast(`${R.peer.name} left and burned the chat`); break;
  }
}
function incoming(x) {
  const m = { id: str(x.id, 40), kind: ['text', 'file', 'card', 'sealed', 'cute', 'sys'].includes(x.kind) ? x.kind : 'text', text: str(x.text), reply: str(x.reply, 800),
    ttl: Object.hasOwn(TTL, x.ttl) ? x.ttl : 'h1', type: ['truth', 'dare', 'flirt'].includes(x.type) ? x.type : '', level: lvl(x.level), me: false, at: Date.now() };
  if (!m.id) return;
  if (R.seen.has(m.id)) return send({ t: 'ack', id: m.id });
  if (m.kind === 'file') {
    if (!/^(image\/(jpeg|png|webp|gif)|video\/[\w.+-]+|audio\/[\w.+-]+)$/.test(x.mime) || !(x.size > 0 && x.size <= MAX_FILE)) return;
    m.mime = x.mime;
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
      h('label', {}, 'Opening look', h('select', { name: 'theme' }, h('option', { value: 'club' }, 'Dark club'), h('option', { value: 'diary' }, 'Diary'))),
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
function route() {
  if (R) closeRoom();
  if (location.hash === '#studio') return studioGate();
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(SESSION)); } catch { /* ignore */ }
  const inv = location.hash.startsWith('#r=') ? readInvite() : null;
  if (saved && (!inv || inv.room === saved.room)) return enter(saved);
  if (inv) return gate(inv);
  home();
  if (location.hash.startsWith('#r=')) toast('That invite link is broken. Ask for a new one.');
}
addEventListener('hashchange', route);
addEventListener('beforeunload', (e) => { if (R?.msgs.size) e.preventDefault(); });
route();
