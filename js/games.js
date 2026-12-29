// The games behind the tiles on the Play tab. State lives in memory only.
import { lock, revive } from './psi.js';
import { DAILY, DAILY_HOT, IOUS, WISHES, GUESSES, FORFEITS, NEVER, BLANKS, fill } from './decks.js';

export const GAMES = {
  never: ['chilli', 'Never have I ever'], blank: ['envelope', 'Fill in the blank'],
  daily: ['candle', 'Question of the day'], match: ['heart', 'Secret match'], guess: ['devil', 'Guess my answer'],
  spin: ['bottle', 'Spin the bottle'], owe: ['cuffs', 'I owe you'],
};

export function createGames({ h, me, peerName, realName, myName, live, send, post, toast, shower, playable, lean, pick, str, rid, tell, talk, room, still, store = null, event = () => {} }) {
  const them = me === 'h' ? 'g' : 'h';
  const box = Object.fromEntries(Object.keys(GAMES).map((k) => [k, h('div')]));
  const here = () => !!store || live(); // with an account, the other half can come later
  const need = () => !live() && h('p.dim', {}, `Needs ${peerName()} in the room.`);
  // Redraw, unless someone is typing in there.
  const draw = (k) => {
    const a = document.activeElement;
    if (!(box[k].contains(a) && a.matches('textarea, input:not([type=checkbox])'))) box[k].replaceChildren(...[views[k]()].flat(3).filter(Boolean));
  };

  // ---- answers that open only when both are in ----
  const duo = new Map(); // key -> { mine, ready, theirs }
  const get = (k) => { if (!duo.has(k)) duo.set(k, {}); return duo.get(k); };
  const push = (k) => {
    const d = get(k);
    if (d.mine == null) return;
    if (store) { if (!d.saved) { d.saved = true; store(`seal:${k}`, d.mine, 14 * 86400); } return; }
    send({ t: 'duo', k, s: 'ready' });
    if (d.ready) send({ t: 'duo', k, s: 'show', v: d.mine });
  };
  const KEYS = /^(day:\d{1,6}|[gnb]:[a-z0-9]{6,40})$/;
  const gameOf = (k) => ({ d: 'daily', g: 'guess', n: 'never', b: 'blank' })[k[0]];
  const named = (text) => fill(text, realName());
  function onDuo(m) {
    const k = str(m.k, 60);
    if (!KEYS.test(k) || (!duo.has(k) && duo.size > 400)) return;
    const d = get(k);
    if (m.s === 'ready') {
      const news = !d.ready;
      d.ready = true;
      if (d.mine != null) send({ t: 'duo', k, s: 'show', v: d.mine });
      else if (news) tell(gameOf(k), `${peerName()} answered. Your turn.`);
    } else if (m.s === 'show' && d.mine != null && d.theirs == null) {
      if (gameOf(k) === 'guess' && !/^[0-3]{2}$/.test(m.v)) return;
      if (gameOf(k) === 'never' && !/^[01]$/.test(m.v)) return;
      d.ready = true; d.theirs = str(m.v, 600);
      if (gameOf(k) === 'guess') score(d);
      if (gameOf(k) === 'never') { sins.me += d.mine === '1'; sins.them += d.theirs === '1'; }
      tell(gameOf(k), 'Both answers are in'); shower();
    }
    draw(gameOf(k));
  }

  // ---- daily ----
  const today = () => Math.floor(Date.now() / 864e5);
  let dailyDraft = '';
  function daily() {
    const n = today(), hot = lean(DAILY_HOT), k = `day:${hot.length ? 1e5 + n : n}`, d = get(k), q = named(hot.length ? hot[n % hot.length].q : DAILY[n % DAILY.length]);
    if (d.mine != null && d.theirs != null) {
      return [h('h3', {}, q), h('div.entry', {}, h('p', {}, h('b', {}, `${peerName()}: `), d.theirs), h('p.dim', {}, h('b', {}, 'You: '), d.mine)),
        h('button', { onclick: () => talk(`${q} — ${d.theirs}`) }, 'Reply in chat'), h('p.small.dim', {}, 'A new one arrives tomorrow.')];
    }
    if (d.mine != null) return [h('h3', {}, q), h('p', {}, h('b', {}, 'You: '), d.mine), h('p.dim', {}, `Sealed. It opens when ${peerName()} answers.`)];
    const t = h('textarea', { value: dailyDraft, maxLength: 600, 'aria-label': q, oninput: () => { dailyDraft = t.value; } });
    return [h('h3', {}, q), h('p.dim', {}, d.ready ? `${peerName()} already answered. Yours opens it.` : 'Neither of you sees the other until both have answered.'), t,
      h('p', {}), h('button.primary', { onclick: () => { const v = t.value.trim(); if (!v) return toast('Write something first'); d.mine = v; push(k); event(d.ready ? 'daily-done' : 'daily'); draw('daily'); } }, 'Seal my answer')];
  }

  // ---- guess my answer ----
  let round = null, answer = null;
  const wins = { me: 0, them: 0, of: 0 };
  function score(d) {
    const [a, g] = d.mine, [ta, tg] = d.theirs;
    wins.of++; wins.me += g === ta; wins.them += tg === a;
  }
  function startGuess() {
    const all = lean(GUESSES); if (!all.length) return toast('Nothing left at these settings');
    const p = pick(all.filter((x) => x.q !== round?.q)) || all[0];
    round = { id: rid(), i: GUESSES.indexOf(p), ...p }; answer = null;
    send({ t: 'guess', id: round.id, i: round.i }); store?.('round', { id: round.id, i: round.i }); draw('guess');
  }
  function guess() {
    const start = (label) => h('button.primary', { disabled: !here(), onclick: startGuess }, label);
    if (!round) return [h('p.dim', {}, 'Answer for yourself, then guess what they picked.'), !here() && need(), start('Start a round')];
    const d = get(`g:${round.id}`), done = d.mine != null;
    if (done && d.theirs != null) {
      const o = round.options, [a, g] = d.mine, [ta, tg] = d.theirs;
      return [h('h3', {}, round.q), h('p', {}, `${peerName()} said “${o[ta]}”. You guessed “${o[g]}”. ${g === ta ? 'You know them too well.' : 'Not even close.'}`),
        h('p', {}, `You said “${o[a]}”. They guessed “${o[tg]}”. ${tg === a ? 'Caught.' : 'Still a mystery.'}`),
        h('p.dim', {}, `You ${wins.me}, ${peerName()} ${wins.them}, after ${wins.of}.`), start('Next round')];
    }
    if (done) return [h('h3', {}, round.q), h('p.dim', {}, `Locked in. Waiting for ${peerName()}.`)];
    const list = (fn) => h('div.levels', {}, round.options.map((x, i) => h('button', { onclick: () => fn(i) }, x)));
    return answer == null
      ? [h('p.tag', {}, '1 of 2: your own answer'), h('h3', {}, round.q), list((i) => { answer = i; draw('guess'); })]
      : [h('p.tag', {}, `2 of 2: what will ${peerName()} say?`), h('h3', {}, round.q), list((i) => { d.mine = `${answer}${i}`; push(`g:${round.id}`); event(d.ready ? 'guess-done' : 'guess'); draw('guess'); })];
  }

  // ---- never have I ever, fill in the blank ----
  // The same sealed round: one line, an answer each, both open together.
  const DECKS = { never: NEVER, blank: BLANKS }, sins = { me: 0, them: 0 }, rounds = {}, used = new Set();
  let blankDraft = '';
  const keyOf = (g) => `${g[0]}:${rounds[g].id}`;
  function begin(g) {
    const all = lean(DECKS[g]); if (!all.length) return toast('Nothing left at these settings');
    let pool = all.filter((x) => !used.has(x)); if (!pool.length) { all.forEach((x) => used.delete(x)); pool = all; }
    const p = pick(pool), r = { id: rid(), i: DECKS[g].indexOf(p) };
    used.add(p); rounds[g] = { ...r, ...p }; blankDraft = '';
    send({ t: 'round', g, ...r }); store?.(`round.${g}`, r); draw(g);
  }
  function onRound(g, m, own) {
    const p = Object.hasOwn(DECKS, g) && Number.isInteger(m?.i) && DECKS[g][m.i], id = str(m?.id, 40);
    if (!p || id === rounds[g]?.id || !/^[a-z0-9]{6,40}$/.test(id) || !playable([p]).length) return;
    used.add(p); rounds[g] = { id, i: m.i, ...p }; if (g === 'blank') blankDraft = '';
    if (!own) tell(g, `${peerName()} started ${GAMES[g][1]}`);
    draw(g);
  }
  const next = (g, label) => h('button.primary', { disabled: !here(), onclick: () => begin(g) }, label);
  const settle = (g, v) => { const d = get(keyOf(g)); d.mine = v; push(keyOf(g)); event(d.ready ? `${g}-done` : g); draw(g); };
  const waiting = (g) => [h('p.dim', {}, `Sealed. It opens when ${peerName()} answers.`), h('button.plain', { onclick: () => begin(g) }, 'Try another one')];
  function never() {
    const r = rounds.never;
    if (!r) return [h('p.dim', {}, 'Answer honestly. Both answers open together.'), !here() && need(), next('never', 'Start a round')];
    const d = get(keyOf('never')), q = `Never have I ever ${named(r.text)}.`, title = h('h3', {}, q);
    if (d.mine == null) return [title, d.ready && h('p.tag', {}, `${peerName()} has answered. Your turn.`), h('div.pair', {}, h('button', { onclick: () => settle('never', '1') }, 'I have'), h('button', { onclick: () => settle('never', '0') }, 'Never')), h('p', {}), h('button.plain', { onclick: () => begin('never') }, 'Skip this one')];
    if (d.theirs == null) return [title, h('p', {}, h('b', {}, 'You: '), d.mine === '1' ? 'I have' : 'Never'), ...waiting('never')];
    const a = d.mine === '1', b = d.theirs === '1';
    return [title, h('p', {}, a && b ? 'You have both done it. Compare notes.' : a ? `Only you have. ${peerName()} wants details.` : b ? `Only ${peerName()} has. Ask for the story.` : 'Neither of you. Yet.'),
      h('p.dim', {}, `Guilty so far: you ${sins.me}, ${peerName()} ${sins.them}.`),
      h('div.row', {}, next('never', 'Next round'), h('button', { onclick: () => talk(q) }, 'Talk about it'))];
  }
  const holes = (text) => text.split('____').length - 1;
  function blank() {
    const r = rounds.blank;
    if (!r) return [h('p.dim', {}, 'You both finish the same sentence in secret, then read them side by side.'), !here() && need(), next('blank', 'Start a round')];
    const d = get(keyOf('blank')), q = named(r.text), n = holes(q);
    // Answers travel as a JSON list, one entry per gap.
    const words = (v) => { try { const l = JSON.parse(v); return Array.isArray(l) ? l.map((x) => str(x, 120)) : []; } catch { return []; } };
    // Read in the writer's own voice, so each sentence names the other person.
    const filled = (v, name) => { const w = words(v); return h('p', {}, fill(r.text, name).split('____').flatMap((x, i) => (i ? [h('b.gap', {}, w[i - 1] || '...'), x] : [x]))); };
    const title = h('h3', {}, q);
    if (d.mine != null && d.theirs != null) {
      return [h('div.entry', {}, h('p.tag', {}, peerName()), filled(d.theirs, myName()), h('p.tag', {}, 'You'), filled(d.mine, realName())),
        h('div.row', {}, next('blank', 'Next round'), h('button', { onclick: () => talk(`${q} — ${words(d.theirs).join(', ')}`) }, 'Reply in chat'))];
    }
    if (d.mine != null) return [filled(d.mine, realName()), ...waiting('blank')];
    const old = words(blankDraft), boxes = Array.from({ length: n }, (_, i) => h('input', { value: old[i] || '', maxLength: 120, placeholder: n > 1 ? `Gap ${i + 1}` : 'Your ending', 'aria-label': `Gap ${i + 1} of ${n}`, autocomplete: 'off', oninput: () => { blankDraft = JSON.stringify(boxes.map((b) => b.value)); } }));
    return [title, d.ready && h('p.tag', {}, `${peerName()} has answered. Yours opens it.`),
      h('form.blanks', { onsubmit: (e) => { e.preventDefault(); const v = boxes.map((b) => b.value.trim()); if (v.some((x) => !x)) return toast(n > 1 ? 'Fill every gap' : 'Write something first'); document.activeElement?.blur(); settle('blank', JSON.stringify(v)); } }, boxes,
        h('div.row', {}, h('button.primary', {}, 'Seal it'), h('button.plain', { type: 'button', onclick: () => begin('blank') }, 'Skip this one')))];
  }

  // ---- secret match ----
  const ticks = new Set();
  let sealed = null, theirList = null, relocked = null, backTwice = null, busy = false, found = null, given = null;
  const KEEP = `dark.match.${room}`;
  if (store) try { const x = JSON.parse(localStorage.getItem(KEEP)); if (x) { sealed = revive(x); x.mixed.forEach(([id]) => id && ticks.add(id)); } } catch { /* tick again */ }
  const share = () => { if (store) { store('m1', { list: sealed.list }); try { localStorage.setItem(KEEP, JSON.stringify(sealed.saved)); } catch { /* works until the app closes */ } } else send({ t: 'm1', list: sealed.list }); };
  async function seal() {
    given = null;
    busy = true; draw('match');
    sealed = await lock(room, [...ticks].filter((id) => playable(WISHES).some((w) => w.id === id)), WISHES.length);
    busy = false; backTwice = null; found = null;
    share(); event(theirList ? 'match-done' : 'match'); give(); draw('match');
  }
  function give() { if (sealed && theirList) { relocked = sealed.relock(theirList); if (relocked) { const m = { list: relocked, of: theirList[0] }; if (store) { if (given !== m.of) { given = m.of; store('m2', m); } } else send({ t: 'm2', ...m }); } check(); } }
  function check() {
    if (!sealed || !relocked || !backTwice) return;
    const was = found;
    found = sealed.matches(backTwice, relocked);
    if (!was) { tell('match', found.length ? 'You matched on something' : 'Secret match is in'); if (found.length) shower(); }
    draw('match');
  }
  function match() {
    const again = h('button.plain', { onclick: () => { sealed = null; found = null; backTwice = null; draw('match'); } }, 'Change my ticks');
    if (busy) return [h('p.dim', {}, 'Sealing...')];
    if (found) {
      const hits = WISHES.filter((w) => found.includes(w.id));
      return [h('h3', {}, hits.length ? 'You both want this.' : 'No match this time.'),
        hits.length ? h('div.hits', {}, hits.map((w) => h('span', {}, w.text))) : h('p.dim', {}, 'Neither of you will know what the other ticked.'),
        hits.length ? h('button.primary', { onclick: () => talk(`We both want: ${hits.map((w) => w.text).join(', ')}`) }, 'Bring it up in chat') : null, again];
    }
    if (sealed) return [h('h3', {}, 'Sealed.'), h('p.dim', {}, `Waiting for ${peerName()} to tick theirs. Only what you both picked will show.`), again];
    return [h('p.dim', {}, 'Tick what you secretly want. Only things you both ticked are ever shown. The rest stays on your phone.'),
      [...playable(WISHES)].sort((a, b) => b.level - a.level).map((w) => h('label.check', {}, h('input', { type: 'checkbox', checked: ticks.has(w.id), onchange: (e) => ticks[e.target.checked ? 'add' : 'delete'](w.id) }), w.text)),
      theirList && h('p.tag', {}, `${peerName()} has sealed theirs.`), h('button.primary', { onclick: seal }, 'Seal my ticks')];
  }

  // ---- spin the bottle ----
  let lastSpin = null;
  let spinState = null, angle = 0, spinTimer;
  const bottle = h('button.bottle', { 'aria-label': 'Spin the bottle', onclick: () => { if (here() && !spinState?.spinning) go(); } });
  function spinTo(s) {
    clearTimeout(spinTimer);
    spinState = { ...s, spinning: true };
    // The neck points up at them, or down at you, on each phone.
    const target = (s.who === me ? 180 : 0) + s.off;
    angle += 1440 + ((target - angle) % 360 + 360) % 360;
    draw('spin');
    requestAnimationFrame(() => { bottle.style.transform = `rotate(${angle}deg)`; });
    spinTimer = setTimeout(() => { spinState.spinning = false; if (s.who === me) navigator.vibrate?.(120); draw('spin'); }, still() ? 0 : 3700);
  }
  let liveSpin = 0;
  // The forfeit names whoever did not lose.
  const doom = (f, who) => fill(f.text, who === me ? realName() : myName());
  const theirSpin = (m, f) => ({ who: m.who, off: Math.max(-30, Math.min(30, Number(m.off) || 0)), text: playable([f]).length ? doom(f, m.who) : 'You get off easy this time.' });
  function go() {
    const f = pick(lean(FORFEITS)) || FORFEITS[2];
    const x = { who: Math.random() < 0.5 ? me : them, off: Math.round(Math.random() * 50 - 25), i: FORFEITS.indexOf(f) }; x.text = doom(f, x.who);
    send({ t: 'spin', ...x }); store?.('spin', { who: x.who, i: x.i, off: x.off, id: (lastSpin = rid()) }); event('spin'); spinTo(x);
  }
  function spin() {
    const s = spinState;
    const mine = s?.who === me;
    return [h('div.ring', {}, h('span', {}, peerName()), bottle, h('span', {}, 'You')),
      s && !s.spinning && h('div', {}, h('h3', {}, mine ? 'It is you.' : `It is ${peerName()}.`), h('p', {}, s.text),
        mine && h('div.row', {}, h('button', { onclick: () => talk(`Forfeit: ${s.text}`) }, 'Do it in chat'),
          h('button', { onclick: () => { add(me, s.text); toast('Added to what you owe'); } }, 'Owe it instead'),
          h('button.plain', { onclick: () => { post({ kind: 'sys', text: 'A forfeit was skipped. No questions asked.' }); spinState = null; draw('spin'); } }, 'Skip'))),
      !here() && need(), !s && here() && h('p.dim.center', {}, 'Tap the bottle.'), h('p', {}), h('button.primary', { disabled: !here() || !!s?.spinning, onclick: go }, s ? 'Spin again' : 'Spin')];
  }

  // ---- I owe you ----
  // asked -> ok -> due (cash in) -> done (they say it is paid) -> paid. gone: refused or let go.
  const STATES = ['asked', 'ok', 'due', 'done', 'paid', 'gone'], SIGNED = ['ok', 'due', 'done', 'paid'];
  const owes = new Map(); // id -> { id, who, text, s, v, at }
  const save = (x, patch, ev) => { Object.assign(x, patch); x.v++; owes.set(x.id, x); send({ t: 'owe', x: { ...x } }); store?.(`o:${x.id}`, { ...x }); if (ev) event(ev, x.text.slice(0, 60)); draw('owe'); };
  function add(who, text) { save({ id: rid(), who, text: str(text, 200), v: 0, at: Date.now() }, { s: who === me ? 'ok' : 'asked' }, 'owe'); }
  function onOwe(x, own) {
    if (!x || (!owes.has(x.id) && owes.size > 500)) return;
    const o = { id: str(x.id, 40), who: x.who === 'h' ? 'h' : 'g', text: str(x.text, 200), s: STATES.includes(x.s) ? x.s : 'asked', v: Math.trunc(Number(x.v)) || 0, at: Math.min(Date.now(), Math.trunc(Number(x.at)) || 0) };
    const old = owes.get(o.id);
    if (!o.id || !o.text || (old && old.v >= o.v)) return;
    if (old) { o.who = old.who; o.text = old.text; o.at = old.at; }
    // Nobody can sign for you, and nobody can call their own debt paid.
    if (!own && o.who === me && SIGNED.includes(o.s) && !SIGNED.includes(old?.s)) o.s = 'asked';
    if (!own && o.who === them && o.s === 'paid') o.s = old?.s === 'paid' ? 'paid' : 'done';
    owes.set(o.id, o);
    if (!own) {
      if (!old && !['gone', 'paid'].includes(o.s)) tell('owe', o.who === me ? `${peerName()} says you owe something` : `${peerName()} owes you something`);
      else if (old && o.s !== old.s && ['due', 'done'].includes(o.s)) tell('owe', o.s === 'due' ? `${peerName()} wants to cash in` : `${peerName()} says it is paid`);
      else if (old && o.s === 'paid' && old.s !== 'paid') { tell('owe', 'Debt paid'); shower(); }
    }
    draw('owe');
  }
  let oweDraft = '', oweWho = them, ideas = null, ideasAt = '';
  const since = (at) => { const d = Math.floor((Date.now() - at) / 864e5); return !at ? '' : d < 1 ? 'since today' : d === 1 ? 'since yesterday' : `for ${d} days`; };
  function owe() {
    const all = [...owes.values()], live_ = all.filter((x) => !['gone', 'paid'].includes(x.s)), paid = all.filter((x) => x.s === 'paid').sort((a, b) => b.at - a.at);
    const btn = (label, s, ev, cls = '') => (x) => h(`button${cls}`, { onclick: () => { if (s === 'paid') shower(); save(x, { s }, ev); } }, label);
    const P = '.primary', no = btn('Refuse', 'gone', null, '.plain'), drop = btn('Let it go', 'gone', null, '.plain');
    const acts = { mine: { asked: [btn('Accept', 'ok', null, P), no], ok: [btn('I paid it', 'done', 'owe-done')], due: [btn('I paid it', 'done', 'owe-done', P)], done: [] },
      theirs: { asked: [btn('Take it back', 'gone', null, '.plain')], ok: [btn('Cash in', 'due', 'owe-due', P), btn('Paid', 'paid', 'owe-paid'), drop], due: [btn('Paid', 'paid', 'owe-paid', P), drop], done: [btn('Yes, paid', 'paid', 'owe-paid', P), btn('Not yet', 'due', 'owe-due')] } };
    const says = { mine: { asked: `${peerName()} says you owe this`, ok: 'You owe this', due: `${peerName()} wants it now`, done: `Waiting for ${peerName()} to agree it is paid` },
      theirs: { asked: `Waiting for ${peerName()} to accept`, ok: 'Yours whenever you want it', due: 'You asked for it', done: `${peerName()} says it is paid` } };
    const coupon = (x) => { const side = x.who === me ? 'mine' : 'theirs'; return h(`div.coupon.${side}${x.s === 'due' ? '.due' : ''}`, {}, h('b', {}, x.text), h('small', {}, [says[side][x.s], x.s === 'ok' && since(x.at)].filter(Boolean).join(', ')), acts[side][x.s].length ? h('div.row', {}, acts[side][x.s].map((f) => f(x))) : null); };
    const rank = { done: 0, due: 1, asked: 2, ok: 3 }, of = (who) => live_.filter((x) => x.who === who).sort((a, b) => rank[a.s] - rank[b.s] || b.at - a.at), a = of(me), b = of(them);
    const list = (l, title, none) => h('div.owed', {}, h('h3', {}, title), l.length ? l.map(coupon) : h('p.dim', {}, none));
    const t = h('input', { value: oweDraft, maxLength: 200, placeholder: 'Or write your own', 'aria-label': 'What is owed', oninput: () => { oweDraft = t.value; } });
    const pool = lean(IOUS), key = pool.map((x) => x.text).join();
    if (!ideas || ideasAt !== key) { ideasAt = key; ideas = [...pool].sort(() => Math.random() - 0.5).slice(0, 6); }
    const form = h('form.sheet.newowe', { onsubmit: (e) => { e.preventDefault(); const v = t.value.trim(); if (!v) return toast('Pick or write what is owed'); oweDraft = ''; t.value = ''; t.blur(); ideas = null; add(oweWho, v); } },
        h('div.row', {}, [[them, `${peerName()} owes me`], [me, 'I owe them']].map(([w, l]) => h('button', { type: 'button', className: oweWho === w ? 'on' : '', 'aria-pressed': String(oweWho === w), onclick: () => { oweWho = w; draw('owe'); } }, l))),
        h('div.chips', {}, ideas.map((x) => h('button', { type: 'button', onclick: () => { t.value = oweDraft = x.text; } }, x.text)), h('button.plain', { type: 'button', onclick: () => { ideas = null; draw('owe'); } }, 'More ideas')),
        h('div.row', {}, h('div.grow', {}, t), h('button.primary', {}, 'Add')));
    const lists = [list(b, `${peerName()} owes you`, 'Nothing yet. Win something.'), list(a, 'You owe', 'Nothing. Suspicious.')];
    return [h('div.score2', {}, h('div', {}, h('b', {}, String(b.length)), h('span', {}, `${peerName()} owes you`)), h('div', {}, h('b', {}, String(a.length)), h('span', {}, 'You owe')), h('div', {}, h('b', {}, String(paid.length)), h('span', {}, 'Paid'))),
      ...(live_.length ? [...lists, form] : [form, ...lists]),
      paid.length ? h('details', {}, h('summary', {}, `Paid (${paid.length})`), paid.slice(0, 20).map((x) => h('p.small.dim', {}, `${x.who === me ? 'You' : peerName()}: ${x.text}`))) : null,
      !store && h('p.small.dim', {}, 'The list lasts as long as the room is open. Screenshot anything worth a coffee.')];
  }

  const views = { never, blank, daily, match, guess, spin, owe };
  Object.keys(views).forEach((k) => box[k].replaceChildren(...[views[k]()].flat(3).filter(Boolean)));
  return {
    box,
    draw: () => Object.keys(views).forEach(draw),
    // After a (re)connection, offer whatever the other phone may have missed.
    sync() {
      for (const k of duo.keys()) push(k);
      if (store) return;
      if (round && get(`g:${round.id}`).theirs == null) send({ t: 'guess', id: round.id, i: round.i });
      for (const g of Object.keys(rounds)) if (get(keyOf(g)).theirs == null) send({ t: 'round', g, id: rounds[g].id, i: rounds[g].i });
      if (sealed) { send({ t: 'm1', list: sealed.list }); give(); }
      for (const x of owes.values()) send({ t: 'owe', x });
    },
    // Someone new sat down (or they left): forget what belonged to the previous guest.
    forget() { duo.clear(); round = null; delete rounds.never; delete rounds.blank; sins.me = sins.them = 0; blankDraft = ''; owes.clear(); ticks.clear(); sealed = theirList = relocked = backTwice = found = spinState = null; wins.me = wins.them = wins.of = 0; Object.keys(views).forEach(draw); },
    // One saved row, on opening the chat or when it changes.
    restore(id, body, data, own) {
      if (id.startsWith('seal:')) {
        const k = id.slice(5, -2);
        if (!KEYS.test(k) || body === null) return;
        const d = get(k);
        if (own) { if (d.mine == null && typeof data === 'string') { d.mine = data; d.saved = true; draw(gameOf(k)); } } else {
          if (!d.ready) onDuo({ k, s: 'ready' });
          if (data != null) onDuo({ k, s: 'show', v: data });
        }
      } else if (id.startsWith('round.')) onRound(id.slice(6, -2), data, own); else if (id.startsWith('round:')) {
        const g = Number.isInteger(data?.i) && GUESSES[data.i], x = str(data?.id, 40);
        if (!g || x === round?.id || !/^[a-z0-9]{6,40}$/.test(x) || !playable([{ topics: [], ...g }]).length) return;
        round = { id: x, i: data.i, ...g }; answer = null; if (!own) tell('guess', `${peerName()} started Guess my answer`); draw('guess');
      } else if (id.startsWith('o:')) onOwe(data, own); else if (id.startsWith('spin:')) {
        const f = FORFEITS[data?.i];
        if (own || !f || !['h', 'g'].includes(data.who) || data.id === lastSpin) return;
        lastSpin = data.id;
        if (Date.now() - liveSpin > 6000) spinTo(theirSpin(data, f));
      } else if (own) { if (id.startsWith('m2:') && data) given = data.of; } else if (id.startsWith('m1:') && data) this.receive({ t: 'm1', list: data.list }); else if (id.startsWith('m2:') && data) this.receive({ t: 'm2', list: data.list, of: data.of });
    },
    stop() { clearTimeout(spinTimer); },
    receive(m) {
      switch (m.t) {
        case 'duo': onDuo(m); return true;
        case 'guess': {
          const g = Number.isInteger(m.i) && GUESSES[m.i], id = str(m.id, 40);
          if (!g || id === round?.id || !/^[a-z0-9]{6,40}$/.test(id) || !playable([{ topics: [], ...g }]).length) return true;
          round = { id, i: m.i, ...g }; answer = null; tell('guess', `${peerName()} started Guess my answer`); draw('guess'); return true;
        }
        case 'round': onRound(str(m.g, 10), m, false); return true;
        case 'm1': if (Array.isArray(m.list)) {
          if (theirList && theirList.join() === m.list.join()) { give(); return true; }
          theirList = m.list.slice(0, 40).map((x) => str(x, 512)); relocked = backTwice = null;
          const had = found; found = null;
          if (sealed) give(); else tell('match', `${peerName()} sealed a secret match. Your turn.`);
          if (!had || !sealed) draw('match');
        } return true;
        case 'm2': if (sealed && m.of === sealed.list[0] && Array.isArray(m.list) && m.list.length === sealed.list.length) { backTwice = m.list.map((x) => str(x, 512)); check(); } return true;
        case 'spin': {
          const f = FORFEITS[m.i];
          // Only known forfeits, and never above what this phone allows.
          if (!f || !['h', 'g'].includes(m.who)) return true;
          liveSpin = Date.now(); spinTo(theirSpin(m, f));
          tell('spin', `${peerName()} spun the bottle`); return true;
        }
        case 'owe': onOwe(m.x); return true;
        default: return false;
      }
    },
  };
}
