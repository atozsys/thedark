// Accounts, search, friend requests and the chat list.
import { h, str, toast, sheet, dismiss, closeBtn, confirmBox, formData, banner, icon } from './ui.js';
import * as cloud from './cloud.js';
import * as bell from './notify.js';
import { STICKERS, THEMES } from './decks.js';

export const BONDS = ['Friend', 'Best friend', 'Crush', 'Girlfriend', 'Boyfriend', 'Partner in crime', 'Life partner', 'Wife', 'Husband', 'Secret', 'Trouble', 'Ex'];
const FACES = ['devil', 'neon', 'cherry', 'heart', 'dice', 'rings', 'candle', 'cuffs', 'pinkrose', 'key', 'bottle'];
export const face = (look, big) => h(`span.face${big ? '.big' : ''}.c${[0, 1, 2, 3, 4, 5].includes(look?.c) ? look.c : 0}`, { 'aria-hidden': 'true' }, h(`span.art.${FACES.includes(look?.a) ? look.a : 'heart'}`));
export const nameOf = (p) => str(p.mine?.nick, 30) || p.name;
export const seenText = (s) => (s == null ? '' : s < 60 ? 'online' : s < 3600 ? `seen ${Math.floor(s / 60)}m ago` : s < 86400 ? `seen ${Math.floor(s / 3600)}h ago` : `seen ${Math.floor(s / 86400)}d ago`);
const ago = (s) => (s == null ? '' : s < 60 ? 'now' : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`);
const USER = /^[a-z][a-z0-9_]{2,19}$/;

export function createSocial({ app, go, land, hero, secret, openChat, pickTheme, bellBtn, bellOn, bellSheet, installBtn, eventText, oldRooms, inRoom, onPeople }) {
  const found = new Map(); // people from the last searches, so opening one is instant
  let list = [], news = new Map(), loaded = false, trouble = null, view = null, timer, busy = false;
  const link = () => `${location.href.split('#')[0]}#@${cloud.me.username}`;
  const try_ = async (f) => { try { return await f(); } catch (e) { toast(cloud.says(e)); return undefined; } };

  // ---------- sign in ----------
  function welcome(joining = false, error = '', was = {}) {
    view = null;
    const pass = h('input', { name: 'pass', type: 'password', required: true, minLength: 8, maxLength: 100, autocomplete: joining ? 'new-password' : 'current-password', value: was.pass || '' });
    const btn = h('button.primary.wide', {}, joining ? 'Create my account' : 'Log in');
    app.replaceChildren(h('div.gate', {}, hero(secret()), h('h1', {}, joining ? 'Pick a name to misbehave under.' : 'Welcome to The Dark.'),
      h('p.dim', {}, joining ? 'No email, no phone number. Just a username and a password.' : 'Find your people, then get them into trouble.'),
      h('form.sheet', { onsubmit: async (e) => {
        const f = formData(e), user = f.user.toLowerCase().replace(/^@/, '');
        f.pass = pass.value; // spaces in a password count
        if (!USER.test(user)) return welcome(joining, 'Usernames are 3 to 20 letters, numbers or _, starting with a letter.', f);
        btn.disabled = true; btn.textContent = joining ? 'Creating...' : 'Opening...';
        try {
          const r = joining ? await cloud.signup(user, f.pass, f.name, { a: FACES[Math.floor(Math.random() * FACES.length)], c: Math.floor(Math.random() * 6) }) : await cloud.login(user, f.pass);
          if (!r.ok) return welcome(joining, { taken: 'That username is taken.', wrong: 'Wrong username or password.', wait: 'Too many tries. Wait 5 minutes.', banned: 'This account is closed.' }[r.why], f);
          reset(); cloud.registerDevice(); land();
        } catch (x) { welcome(joining, cloud.says(x), f); }
      } }, error && h('p.err', { role: 'alert' }, error),
      h('label', {}, 'Username', h('input', { name: 'user', required: true, maxLength: 21, autocapitalize: 'none', autocomplete: 'username', spellcheck: false, value: was.user || '' })),
      joining && h('label', {}, 'Name people see', h('input', { name: 'name', required: true, maxLength: 30, autocomplete: 'nickname', value: was.name || '' })),
      h('label', {}, 'Password', pass), h('label.check', {}, h('input', { type: 'checkbox', onchange: (e) => { pass.type = e.target.checked ? 'text' : 'password'; } }), 'Show password'),
      joining && h('p.small', {}, 'Write it down. It also locks your chats, so nobody can reset it for you, not even the admin.'),
      joining && h('label.check', {}, h('input', { type: 'checkbox', required: true, name: 'adult' }), 'I am 18 or older'), btn),
      h('p.swap', {}, joining ? 'Already in? ' : 'New here? ', h('button.plain', { onclick: () => welcome(!joining) }, joining ? 'Log in' : 'Create an account')),
      oldRooms(), installBtn(), h('div.foot', {}, h('button.plain', { onclick: pickTheme }, 'Change the look'), h('button.plain', { onclick: () => { location.hash = 'quick'; } }, 'Quick room, no account'))));
  }

  // ---------- data ----------
  function reset() { turn = 0; found.clear(); clearTimeout(timer); list = []; news = new Map(); loaded = false; trouble = null; }
  async function refresh() {
    if (!cloud.me || busy) return;
    busy = true;
    const was = cloud.me.username;
    try {
      const l = await cloud.people(), n = await cloud.news(l.filter((p) => p.friends && !p.swapped));
      if (cloud.me?.username !== was) return;
      const count = (m, open) => [...m].reduce((s, [u, x]) => s + (u === open ? 0 : x.unread), 0), open = inRoom();
      if (loaded) {
        if (count(n, open) > count(news, open)) {
          bell.notify();
          const p = l.find((q) => q.username !== open && (n.get(q.username)?.unread || 0) > (news.get(q.username)?.unread || 0));
          if (p && view !== 'chats') banner(line_(p, n.get(p.username)), () => go(p.username));
        }
        if (l.filter((p) => p.asked_me && !p.friends).length > list.filter((p) => p.asked_me && !p.friends).length) { bell.notify('You have a new request'); toast('Someone wants to connect'); }
      }
      list = l; news = n; loaded = true; trouble = null;
      onPeople(list); draw();
    } catch (e) { trouble = e; draw(); } finally { busy = false; }
  }
  let turn = 0;
  const line_ = (p, x) => (x.last?.kind === 'event' ? preview(x, p) : `${nameOf(p)}: ${preview(x, p)}`);
  function start() {
    const mine = ++turn;
    clearTimeout(timer);
    const loop = async () => { if (!cloud.me || mine !== turn) return; if (!document.hidden || !loaded) await refresh(); if (mine === turn) timer = setTimeout(loop, inRoom() ? 12000 : 5000); };
    loop();
  }
  const person = (u) => list.find((p) => p.username === u);

  // ---------- frame ----------
  let pane, tabs;
  // Find people gets its own tab only until you have somebody to talk to.
  function drawTabs() {
    if (!tabs) return;
    const waiting = list.filter((p) => p.asked_me && !p.friends).length, solo = !list.some((p) => p.friends), on = view === 'find' && !solo ? 'me' : view;
    const tab = (id, text, n) => h('button', { 'aria-current': on === id ? 'page' : null, 'aria-selected': String(on === id), onclick: () => { location.hash = id === 'chats' ? '' : id; if (id === 'chats') go(); } }, text, n ? h('span.badge', {}, String(n)) : null);
    tabs.replaceChildren(...[tab('chats', 'Chats', waiting), solo && loaded && tab('find', 'Find people'), tab('me', 'Me')].filter(Boolean));
  }
  function frame(which, title, ...kids) {
    view = which;
    tabs = h('nav.tabs'); drawTabs();
    pane = h('section.pane.scroll.enter', {}, h('div', {}, h('h1', {}, title), ...kids));
    app.replaceChildren(h('div.room.solo', {}, h('div.body', {}, pane), tabs));
  }
  const line = (p, extra, onclick) => h('button.person', { onclick }, face(p.look), h('span.grow', {}, h('b', {}, nameOf(p)), h('small', {}, `@${p.username}`), extra));

  // ---------- chats ----------
  const listBox = h('div');
  const said = (m) => (m.ttl === 'once' ? 'View once' : m.kind === 'file' ? { image: 'Photo', video: 'Video', audio: 'Voice note' }[str(m.mime).split('/')[0]] || 'File'
    : m.kind === 'sticker' ? `Sticker: ${Object.hasOwn(STICKERS, m.text) ? STICKERS[m.text].text : ''}` : m.kind === 'sealed' ? 'Sealed question' : m.kind === 'card' ? `Sent a ${str(m.type, 10)} card` : m.fx === 'whisper' ? 'Whispered something' : str(m.text, 80));
  function preview(x, p) {
    const m = x?.last;
    if (!m) return x?.seq ? 'Something new' : 'Say something first';
    if (m.kind === 'event') return eventText(m, m.me, nameOf(p)) || 'Something new';
    return `${m.me ? 'You: ' : ''}${said(m)}`;
  }
  function draw() {
    drawTabs();
    if (view === 'person') return redrawPerson?.();
    if (view !== 'chats') return;
    const asks = list.filter((p) => !p.friends && p.asked_me), sent = list.filter((p) => !p.friends && !p.asked_me);
    const pals = list.filter((p) => p.friends).sort((a, b) => (news.get(a.username)?.age ?? 9e9) - (news.get(b.username)?.age ?? 9e9));
    listBox.replaceChildren(...[
      trouble && h('p.err', { role: 'alert' }, cloud.says(trouble)),
      !loaded && !trouble && h('p.dim', {}, 'Loading...'),
      asks.length > 0 && h('div.asks', {}, h('h2', {}, 'Want to connect'), asks.map((p) => h('div.sheet.ask', {}, line(p, p.note.as && h('span.bond', {}, `Calls you: ${str(p.note.as, 30)}`), () => go(p.username)),
        h('div.row', {}, h('button.primary', { onclick: () => connect(p) }, 'Accept'), h('button', { onclick: () => decline(p) }, 'Not now'))))),
      ...pals.map((p) => {
        const x = news.get(p.username);
        return h('div.pal', {}, h('button.person', { onclick: () => go(p.username) }, face(p.look), h('span.grow', {}, h('b', {}, nameOf(p), p.mine.as && h('span.bond', {}, str(p.mine.as, 30))), h('small.cut', {}, p.swapped ? 'Security warning. Open to read it.' : preview(x, p))),
          h('span.side', {}, h('small', {}, x?.age != null ? ago(x.age) : ''), x?.unread ? h('span.badge', {}, String(x.unread)) : p.seen != null && p.seen < 60 ? h('i.dotlive', { title: 'Online' }) : null)),
          h('button.plain.ic', { 'aria-label': `Options for ${nameOf(p)}`, title: 'Unfriend, block or report', onclick: () => more(p) }, icon('dots')));
      }),
      sent.length > 0 && h('div.asks', {}, h('h2', {}, 'Waiting for a yes'), sent.map((p) => line(p, null, () => go(p.username)))),
      loaded && !list.length && h('div.sheet', {}, h('h2', {}, 'It is quiet in here.'), h('p', {}, 'Search for a username, or send someone your link.'), h('div.row', {}, h('button.primary', { onclick: () => { location.hash = 'find'; } }, 'Find people'), h('button', { onclick: shareMe }, 'Share my link'))),
    ].filter(Boolean));
  }
  // Asks once at the top of the list, on phones and computers, until it is answered or closed.
  function nudge() {
    if (!bell.supported || bell.allowed() || bell.quiet() || localStorage.getItem('dark.nonudge')) return null;
    const no = bell.refused(), box = h('div.nudge', {}, icon('bell'), h('span', {}, no ? 'Notifications are blocked here.' : 'Get a notification when they write.'), h('button', { onclick: no ? bellSheet : bellOn }, no ? 'Fix it' : 'Turn on'),
      h('button.plain', { 'aria-label': 'Not now', onclick: () => { localStorage.setItem('dark.nonudge', '1'); box.remove(); } }, '✕'));
    return box;
  }
  function chats() { frame('chats', 'The Dark', installBtn(), nudge(), listBox); draw(); start(); }
  async function shareMe() {
    try { if (navigator.share) await navigator.share({ url: link() }); else { await navigator.clipboard.writeText(link()); toast('Link copied'); } } catch (e) { if (e.name !== 'AbortError') toast(`Your username is @${cloud.me.username}`); }
  }

  // ---------- find ----------
  function find() {
    const out = h('div', { 'aria-live': 'polite' });
    let n = 0, t;
    const look = async (q) => {
      const mine = ++n;
      if (q.length < 2) return out.replaceChildren(h('p.dim', {}, 'Type at least 2 letters of a username or name.'));
      try {
        const r = await cloud.find(q);
        if (mine !== n) return;
        for (const p of r) found.set(p.username, p);
        out.replaceChildren(...(r.length ? r.map((p) => { const k = person(p.username) || { ...p, mine: {} }; return line(k, h('span.bond', {}, k.friends ? 'Friend' : k.asked_me ? 'Wants to connect' : 'asked_me' in k ? 'Asked' : 'Connect'), () => go(p.username)); }) : [h('p', {}, 'Nobody by that name. Check the spelling, or send them your link.')]));
      } catch (e) { if (mine === n) out.replaceChildren(h('p.err', {}, cloud.says(e))); }
    };
    const box = h('input', { type: 'search', placeholder: 'Username or name', 'aria-label': 'Search people', autocapitalize: 'none', autocomplete: 'off', spellcheck: false, maxLength: 30, oninput: () => { clearTimeout(t); t = setTimeout(() => look(box.value.trim().replace(/^@/, '')), 300); } });
    frame('find', 'Find people', list.some((p) => p.friends) && h('button.plain.back', { onclick: () => { location.hash = 'me'; } }, '← Me'), box, h('p', {}), out, h('div.sheet.mine', {}, h('p', {}, 'Your username is ', h('b', {}, `@${cloud.me.username}`)), h('button', { onclick: shareMe }, 'Share my link')));
    look(''); box.focus(); start();
  }

  // ---------- connecting ----------
  // Used to ask, to accept, and to change your mind later.
  function connect(p, then) {
    const old = p.mine || {}, known = p.friends;
    let as = str(old.as, 30) || 'Friend';
    const own = h('input', { maxLength: 30, placeholder: 'Or write your own', 'aria-label': 'Your own word for them', value: BONDS.includes(as) ? '' : as, oninput: () => { as = own.value.trim() || 'Friend'; mark(); } });
    const chips = h('div.chips', {}, BONDS.map((b) => h('button', { onclick: () => { as = b; own.value = ''; mark(); } }, b)));
    const mark = () => [...chips.children].forEach((c) => { const on = c.textContent === as; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
    mark();
    const nick = h('input', { maxLength: 30, placeholder: p.name, value: str(old.nick, 30) }), show = h('input', { type: 'checkbox', checked: old.show !== false });
    const btn = h('button.primary.wide', { onclick: async () => {
      btn.disabled = true;
      const l = { as, nick: nick.value.trim(), show: show.checked };
      try {
        const r = known ? await cloud.relabel(p, l).then(() => 'saved') : await cloud.ask(p, l);
        dismiss();
        toast({ saved: 'Saved', friends: `You and ${l.nick || p.name} are connected`, asked: 'Asked. Now act casual.', slow: 'You have 30 requests waiting. Let some of them answer first.', no: 'You cannot connect with this person.' }[r]);
        if (r === 'asked' || r === 'friends') cloud.ring(p.username, 0);
        await refresh(); then?.();
        if (r === 'friends' || r === 'asked') go(p.username);
      } catch (e) { btn.disabled = false; toast(cloud.says(e)); }
    } }, known ? 'Save' : p.asked_me ? 'Accept' : 'Send request');
    sheet(h('h2', {}, `What is ${p.name} to you?`), chips, own, h('p', {}), h('label', {}, 'Nickname (only you see it)', nick), h('label.check', {}, show, 'Let them see what I call them'), h('p', {}), btn, closeBtn('Cancel'));
  }
  const decline = (p) => confirmBox(`Say no to ${p.name}?`, 'They are not told. They could ask again.', 'Say no', () => try_(async () => { await cloud.unfriend(p.username); await refresh(); go(); }));
  const unfriend = (p) => confirmBox(`Unfriend ${nameOf(p)}?`, 'You both lose this chat. The messages, photos, slambook and games are deleted for good.', 'Unfriend', () => cut(p, false));
  function more(p) {
    sheet(h('h2', {}, nameOf(p)), h('div.menu', {},
      p.friends && h('button', { onclick: () => unfriend(p) }, 'Unfriend and delete the chat'),
      h('button', { onclick: () => confirmBox(`Block ${nameOf(p)}?`, 'They cannot find you or ask again. Any chat between you is deleted for good.', 'Block', () => cut(p, true)) }, 'Block'),
      h('button', { onclick: () => report(p) }, 'Report')), closeBtn());
  }
  const cut = (p, block) => try_(async () => {
    go(); // leaves the chat first, so nothing is written back
    if (p.friends) { const r = new cloud.Room(await cloud.pairWith(p)); await r.open(); await r.burnAll(); await r.forgetFiles(() => true); }
    await cloud.unfriend(p.username, block); await refresh(); toast(block ? 'Blocked' : 'Unfriended');
  });
  function report(p) {
    sheet(h('h2', {}, `Report ${p.name}`), h('p.dim', {}, 'The admin sees what you write here, and never your chats.'),
      h('form', { onsubmit: async (e) => { const { why } = formData(e); await try_(async () => { await cloud.report(p.username, why); dismiss(); toast('Reported'); }); } }, h('label', {}, 'What happened?', h('textarea', { name: 'why', required: true, maxLength: 500 })), h('button.primary.wide', {}, 'Send report')), closeBtn('Cancel'));
  }

  // ---------- one person ----------
  let redrawPerson = null;
  async function open(u) {
    if (!loaded) { frame('wait', 'One moment'); await refresh(); if (location.hash.toLowerCase() !== `#@${u}`) return; }
    if (!turn) start();
    if (u === cloud.me.username) { location.hash = 'me'; return; }
    let p = person(u);
    if (p?.friends && p.swapped) return warned(p);
    if (p?.friends) return openChat(p, news.get(u)?.unread || 0);
    if (!p && found.has(u)) p = { ...found.get(u), mine: {}, note: {} };
    if (!p) { frame('wait', 'One moment'); const r = await try_(() => cloud.find(u)); if (location.hash.toLowerCase() !== `#@${u}`) return; p = r?.find((x) => x.username === u); if (p) p = { ...p, mine: {}, note: {} }; }
    if (!p) return frame('gone', 'Nobody here', h('p', {}, `There is no @${u} you can open.`), h('button.primary', { onclick: () => { location.hash = 'find'; } }, 'Find people'));
    const paint = () => {
      const now = person(u); if (now?.friends) { redrawPerson = null; return go(u); }
      if (now) p = now;
      const asked = !!now;
      frame('person', p.name, h('div.card', {}, face(p.look, true), h('p.dim', {}, `@${p.username}`), p.bio && h('p.quote', {}, p.bio),
        p.asked_me && h('p', {}, p.note.as ? `Wants to connect. Calls you: ${str(p.note.as, 30)}` : 'Wants to connect with you.'),
        h('div.menu', {}, !asked || p.asked_me ? h('button.primary', { onclick: () => connect(p) }, p.asked_me ? 'Accept' : 'Connect') : h('p', {}, 'You asked. Chat, games and slambook open when they say yes.'),
          asked && h('button', { onclick: () => (p.asked_me ? decline(p) : try_(async () => { await cloud.unfriend(p.username); await refresh(); go(); toast('Request taken back'); })) }, p.asked_me ? 'Not now' : 'Take it back'), h('button.plain', { onclick: () => more(p) }, 'Block or report'))));
      sig = JSON.stringify(now || null);
    };
    let sig;
    redrawPerson = () => { if (location.hash.toLowerCase() === `#@${u}` && JSON.stringify(person(u) || null) !== sig) paint(); };
    paint();
  }
  const warned = (p) => frame('gone', 'This does not look right', h('p', {}, `The security key for @${p.username} changed. Someone may be trying to read this chat, so it stays closed. Ask them about it in person or by phone.`), h('button', { onclick: () => more(p) }, 'Remove or block'));

  // ---------- me ----------
  function mine() {
    const me = cloud.me, look = { ...me.look };
    const pic = h('div.center');
    const paint = () => { pic.replaceChildren(face(look, true)); faces.childNodes.forEach((b, i) => b.classList.toggle('on', FACES[i] === look.a)); };
    const faces = h('div.faces', {}, FACES.map((a) => h('button', { type: 'button', 'aria-label': `Picture: ${a}`, onclick: () => { if (look.a === a) look.c = ((look.c || 0) + 1) % 6; look.a = a; paint(); } }, h(`span.art.${a}`))));
    paint();
    frame('me', me.name, h('div', secret(), pic), h('p.dim.center', {}, `@${me.username}`),
      h('div.menu', {}, h('button.primary', { onclick: () => { location.hash = 'find'; } }, 'Find people'), h('button', { onclick: shareMe }, 'Share my link'), installBtn()), h('h2.more', {}, 'My profile'),
      h('form', { onsubmit: async (e) => { const f = formData(e); await try_(async () => { await cloud.saveProfile({ name: f.name, bio: f.bio, look, hidden: !!f.hidden }); toast('Saved'); mine(); }); } },
        h('p.small.dim', {}, 'Pick a picture. Tap it again to change its colour.'), faces, h('label', {}, 'Name', h('input', { name: 'name', required: true, maxLength: 30, value: me.name })),
        h('label', {}, 'About you', h('textarea', { name: 'bio', maxLength: 140, rows: 2, value: me.bio || '' })),
        h('label.check', {}, h('input', { type: 'checkbox', name: 'hidden', checked: me.hidden }), 'Only people who type my exact username can find me'), h('p', {}), h('button.primary.wide', {}, 'Save')),
      h('h2.more', {}, 'Settings'), h('div.menu', {}, h('button', { onclick: pickTheme }, 'Change the look'), bellBtn(),
        h('button', { onclick: password }, 'Change password'), h('button', { onclick: blocks }, 'Blocked people'), me.admin && h('button', { onclick: () => { location.hash = 'admin'; } }, 'Admin'),
        h('button', { onclick: () => confirmBox('Log out?', 'Your chats stay safe. You need your password to come back.', 'Log out', async () => { await cloud.logout(); reset(); location.hash = ''; go(); }) }, 'Log out'),
        h('button.plain', { onclick: erase }, 'Delete my account')),
      h('p.small.dim', {}, 'Chats, slambook pages and what you call people are scrambled on your phone before they are saved. Your username, name, bio and friend list are not.'));
  }
  const word = (name, label, ac) => h('label', {}, label, h('input', { name, type: 'password', required: true, minLength: 8, maxLength: 100, autocomplete: ac }));
  const raw = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };
  function password() {
    sheet(h('h2', {}, 'Change password'), h('form', { onsubmit: async (e) => { const f = raw(e); await try_(async () => { if (await cloud.changePassword(f.old, f.next)) { dismiss(); toast('Changed. Other phones are logged out.'); } else toast('The old password is wrong'); }); } },
      word('old', 'Old password', 'current-password'), word('next', 'New password', 'new-password'), h('button.primary.wide', {}, 'Change it')), closeBtn('Cancel'));
  }
  async function blocks() {
    const l = await try_(() => cloud.blocklist());
    if (l) sheet(h('h2', {}, 'Blocked people'), l.length ? l.map((u) => h('div.item', {}, h('span', {}, `@${u}`), h('button', { onclick: () => try_(async () => { await cloud.unblock(u); blocks(); }) }, 'Unblock'))) : h('p.dim', {}, 'Nobody.'), closeBtn());
  }
  function erase() {
    sheet(h('h2', {}, 'Delete your account?'), h('p', {}, 'Your profile, friends and every chat you are in are deleted for good, for both people.'), h('form', { onsubmit: async (e) => {
      const f = raw(e);
      await try_(async () => {
        const rooms = await Promise.all(list.filter((p) => p.friends).map(cloud.pairWith));
        if (!(await cloud.checkPassword(f.pass))) return toast('Wrong password');
        for (const k of rooms) { const r = new cloud.Room(k); await r.open(); await r.burnAll(); }
        await cloud.deleteMe(f.pass); await cloud.logout(false); dismiss(); reset(); location.hash = ''; go(); toast('Deleted');
      });
    } }, word('pass', 'Your password', 'current-password'), h('button.primary.wide', {}, 'Delete everything')), closeBtn('Keep it'));
  }

  // ---------- admin ----------
  async function admin() {
    frame('admin', 'Admin', h('p.dim', {}, 'Loading...'));
    const d = await try_(() => cloud.admin());
    if (!d || view !== 'admin') return;
    const act = (what, user, id) => try_(async () => { await cloud.adminDo(what, user, id); admin(); });
    frame('admin', 'Admin', h('p.dim', {}, 'Accounts and reports. Chats are locked with keys only their two people have, so they cannot be shown here.'),
      h('div.stats', {}, [['People', d.total], ['Active today', d.today], ['Chats', d.chats], ['Storage', `${(d.bytes / 1048576).toFixed(1)} MB`]].map(([k, v]) => h('div', {}, h('b', {}, String(v)), k))),
      h('h2.more', {}, 'Reports'), d.reports.length ? d.reports.map((r) => h('div.item', {}, h('div', {}, h('b', {}, `@${r.about}`), h('div', {}, r.reason), h('small.dim', {}, `from @${r.by}, ${r.on}`)), h('button', { onclick: () => act('done', null, r.id) }, 'Done'))) : h('p.dim', {}, 'None.'),
      h('h2.more', {}, 'People'), d.users.map((u) => h('div.item', {}, h('div', {}, h('b', {}, u.name), ` @${u.username}`, h('div.small.dim', {}, `${u.friends} ${u.friends === 1 ? 'friend' : 'friends'}, ${seenText(u.seen)}, joined ${u.joined}`)),
        u.admin ? h('span.bond', {}, 'Admin') : h('button', { onclick: () => (u.banned ? act('unban', u.username) : confirmBox(`Close @${u.username}?`, 'They are logged out and hidden from everyone until you undo it.', 'Close account', () => act('ban', u.username))) }, u.banned ? 'Reopen' : 'Close account'))));
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden && cloud.me) refresh(); });
  return { preview: said, welcome, chats, find, mine, admin, open, connect, more, unfriend, refresh, start, person, reset, closeView: () => { view = null; } };
}
