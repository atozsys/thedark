// The games behind the tiles on the Play tab. State lives in memory only.
import { lock } from './psi.js';
import { DAILY, WISHES, GUESSES, FORFEITS } from './decks.js';

export const GAMES = {
  daily: ['candle', 'Question of the day'], match: ['heart', 'Secret match'], guess: ['devil', 'Guess my answer'],
  spin: ['bottle', 'Spin the bottle'], touch: ['rings', 'Touch together'], owe: ['cuffs', 'I owe you'],
};

export function createGames({ h, me, peerName, live, send, post, toast, shower, playable, pick, str, rid, tell, talk, room, still, store = null }) {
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
  const gameOf = (k) => (k.startsWith('day:') ? 'daily' : 'guess');
  function onDuo(m) {
    const k = str(m.k, 60);
    if (!/^(day:\d{1,6}|g:[a-z0-9]{6,40})$/.test(k) || (!duo.has(k) && duo.size > 400)) return;
    const d = get(k);
    if (m.s === 'ready') {
      const news = !d.ready;
      d.ready = true;
      if (d.mine != null) send({ t: 'duo', k, s: 'show', v: d.mine });
      else if (news) tell(gameOf(k), `${peerName()} answered. Your turn.`);
    } else if (m.s === 'show' && d.mine != null && d.theirs == null) {
      if (gameOf(k) === 'guess' && !/^[0-3]{2}$/.test(m.v)) return;
      d.ready = true; d.theirs = str(m.v, 600);
      if (gameOf(k) === 'guess') score(d);
      tell(gameOf(k), 'Both answers are in'); shower();
    }
    draw(gameOf(k));
  }

  // ---- daily ----
  const today = () => Math.floor(Date.now() / 864e5);
  let dailyDraft = '';
  function daily() {
    const n = today(), k = `day:${n}`, d = get(k), q = DAILY[n % DAILY.length];
    if (d.mine != null && d.theirs != null) {
      return [h('h3', {}, q), h('div.entry', {}, h('p', {}, h('b', {}, `${peerName()}: `), d.theirs), h('p.dim', {}, h('b', {}, 'You: '), d.mine)),
        h('button', { onclick: () => talk(`${q} — ${d.theirs}`) }, 'Reply in chat'), h('p.small.dim', {}, 'A new one arrives tomorrow.')];
    }
    if (d.mine != null) return [h('h3', {}, q), h('p', {}, h('b', {}, 'You: '), d.mine), h('p.dim', {}, `Sealed. It opens when ${peerName()} answers.`)];
    const t = h('textarea', { value: dailyDraft, maxLength: 600, 'aria-label': q, oninput: () => { dailyDraft = t.value; } });
    return [h('h3', {}, q), h('p.dim', {}, d.ready ? `${peerName()} already answered. Yours opens it.` : 'Neither of you sees the other until both have answered.'), t,
      h('p', {}), h('button.primary', { onclick: () => { const v = t.value.trim(); if (!v) return toast('Write something first'); d.mine = v; push(k); draw('daily'); } }, 'Seal my answer')];
  }

  // ---- guess my answer ----
  let round = null, answer = null;
  const wins = { me: 0, them: 0, of: 0 };
  function score(d) {
    const [a, g] = d.mine, [ta, tg] = d.theirs;
    wins.of++; wins.me += g === ta; wins.them += tg === a;
  }
  function startGuess() {
    const all = playable(GUESSES); if (!all.length) return toast('Nothing left with these boundaries');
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
      : [h('p.tag', {}, `2 of 2: what will ${peerName()} say?`), h('h3', {}, round.q), list((i) => { d.mine = `${answer}${i}`; push(`g:${round.id}`); draw('guess'); })];
  }

  // ---- secret match ----
  const ticks = new Set();
  let sealed = null, theirList = null, relocked = null, backTwice = null, busy = false, found = null;
  async function seal() {
    busy = true; draw('match');
    sealed = await lock(room, [...ticks].filter((id) => playable(WISHES).some((w) => w.id === id)), WISHES.length);
    busy = false; backTwice = null; found = null;
    send({ t: 'm1', list: sealed.list }); give(); draw('match');
  }
  function give() { if (sealed && theirList) { relocked = sealed.relock(theirList); if (relocked) send({ t: 'm2', list: relocked, of: theirList[0] }); check(); } }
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
      playable(WISHES).map((w) => h('label.check', {}, h('input', { type: 'checkbox', checked: ticks.has(w.id), onchange: (e) => ticks[e.target.checked ? 'add' : 'delete'](w.id) }), w.text)),
      theirList && h('p.tag', {}, `${peerName()} has sealed theirs.`), h('button.primary', { onclick: seal }, 'Seal my ticks')];
  }

  // ---- spin the bottle ----
  let spinState = null, angle = 0, spinTimer;
  const bottle = h('div.bottle', { 'aria-hidden': 'true' });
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
  function spin() {
    const s = spinState, go = () => {
      const f = pick(playable(FORFEITS)) || FORFEITS[2];
      const x = { who: Math.random() < 0.5 ? me : them, off: Math.round(Math.random() * 50 - 25), i: FORFEITS.indexOf(f), text: f.text };
      send({ t: 'spin', ...x }); spinTo(x);
    };
    const mine = s?.who === me;
    return [h('div.ring', {}, h('span', {}, peerName()), bottle, h('span', {}, 'You')),
      s && !s.spinning && h('div', {}, h('h3', {}, mine ? 'It is you.' : `It is ${peerName()}.`), h('p', {}, s.text),
        mine && h('div.row', {}, h('button', { onclick: () => talk(`Forfeit: ${s.text}`) }, 'Do it in chat'),
          h('button', { onclick: () => { add(me, s.text); toast('Added to what you owe'); } }, 'Owe it instead'),
          h('button.plain', { onclick: () => { post({ kind: 'sys', text: 'A forfeit was skipped. No questions asked.' }); spinState = null; draw('spin'); } }, 'Skip'))),
      need(), h('p', {}), h('button.primary', { disabled: !live() || !!s?.spinning, onclick: go }, s ? 'Spin again' : 'Spin')];
  }

  // ---- touch together ----
  const mineDot = h('i.dot.mine'), theirDot = h('i.dot.theirs'), hint = h('p.dim', {}, '');
  let my = null, their = null, theirAt = 0, lastSend = 0, since = 0, beat;
  const place = (el, p) => { el.style.opacity = p ? 1 : 0; if (p) { el.style.left = `${p[0] * 100}%`; el.style.top = `${p[1] * 100}%`; } };
  const pad = h('div.pad', { role: 'img', 'aria-label': 'Touch pad shared with your partner',
    onpointerdown: (e) => { try { pad.setPointerCapture(e.pointerId); } catch { /* fine without it */ } move(e, true); },
    onpointermove: (e) => { if (my) move(e); }, onpointerup: lift, onpointercancel: lift, oncontextmenu: (e) => e.preventDefault() }, theirDot, mineDot);
  function move(e, first) {
    const r = pad.getBoundingClientRect(), c = (v) => Math.min(1, Math.max(0, v));
    my = [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)];
    if (first || Date.now() - lastSend > 60) { lastSend = Date.now(); send({ t: 'touch', x: my[0], y: my[1] }); }
    if (first) { clearInterval(beat); beat = setInterval(() => { if (my) send({ t: 'touch', x: my[0], y: my[1] }); feel(); }, 400); }
    feel();
  }
  function lift() { my = null; clearInterval(beat); send({ t: 'touch' }); feel(); }
  function feel() {
    if (their && Date.now() - theirAt > 1500) their = null;
    place(mineDot, my); place(theirDot, their);
    const close = my && their && Math.hypot(my[0] - their[0], my[1] - their[1]) < 0.17;
    if (close && !since) { since = Date.now(); navigator.vibrate?.([40, 60, 40]); }
    if (!close) since = 0;
    if (close && since > 0 && Date.now() - since > 1500) { since = Infinity; shower(); navigator.vibrate?.(300); }
    pad.classList.toggle('together', !!close);
    hint.textContent = close ? 'There you are.' : their ? `${peerName()} is touching. Find them.` : 'Press and hold. When your fingers meet, both phones glow.';
  }
  function touch() { feel(); return [need(), hint, pad, h('p.small.dim', {}, 'Buzzing works on Android. iPhones only glow.')]; }

  // ---- I owe you ----
  const owes = new Map(); // id -> { id, who, text, s: asked | ok | gone, v }
  const save = (x, patch) => { Object.assign(x, patch); x.v++; owes.set(x.id, x); send({ t: 'owe', x: { ...x } }); store?.(`o:${x.id}`, { ...x }); draw('owe'); };
  function add(who, text) { const x = { id: rid(), who, text: str(text, 200), v: 0 }; save(x, { s: who === me ? 'ok' : 'asked' }); }
  function onOwe(x, own) {
    if (!x || (!owes.has(x.id) && owes.size > 500)) return;
    const o = { id: str(x.id, 40), who: x.who === 'h' ? 'h' : 'g', text: str(x.text, 200), s: ['asked', 'ok', 'gone'].includes(x.s) ? x.s : 'asked', v: Math.trunc(Number(x.v)) || 0 };
    const old = owes.get(o.id);
    if (!o.id || !o.text || (old && old.v >= o.v)) return;
    if (old) { o.who = old.who; o.text = old.text; }
    if (!own && o.who === me && o.s === 'ok' && old?.s !== 'ok') o.s = 'asked'; // nobody can sign for you
    owes.set(o.id, o);
    if (!old && o.s !== 'gone') tell('owe', o.who === me ? `${peerName()} says you owe something` : `${peerName()} owes you something`);
    draw('owe');
  }
  let oweDraft = '', oweWho = them;
  function owe() {
    const line = (x) => h('div.item', {}, h('div', {}, x.text, x.s === 'asked' && h('div.small.dim', {}, x.who === me ? 'Waiting for your yes' : `Waiting for ${peerName()} to accept`)),
      x.who === me && x.s === 'asked' ? [h('button.primary', { onclick: () => save(x, { s: 'ok' }) }, 'Fine'), h('button', { onclick: () => save(x, { s: 'gone' }) }, 'No')]
        : x.who !== me && h('button', { onclick: () => { if (x.s === 'ok') shower(); save(x, { s: 'gone' }); } }, x.s === 'ok' ? 'Paid' : 'Cancel'));
    const list = (who, title) => { const l = [...owes.values()].filter((x) => x.who === who && x.s !== 'gone'); return h('div.owed', {}, h('h3', {}, title), l.length ? l.map(line) : h('p.dim', {}, 'Nothing. Yet.')); };
    const t = h('input', { value: oweDraft, maxLength: 200, placeholder: 'A song, a voice note, a real coffee', 'aria-label': 'What is owed', oninput: () => { oweDraft = t.value; } });
    return [list(me, 'You owe'), list(them, `${peerName()} owes`),
      h('form', { onsubmit: (e) => { e.preventDefault(); const v = t.value.trim(); if (!v) return; oweDraft = ''; t.value = ''; t.blur(); add(oweWho, v); } },
        h('div.row', {}, [[them, 'They owe me'], [me, 'I owe them']].map(([w, l]) => h('button', { type: 'button', className: oweWho === w ? 'on' : '', 'aria-pressed': String(oweWho === w), onclick: () => { oweWho = w; draw('owe'); } }, l))),
        h('div.row.gap', {}, h('div.grow', {}, t), h('button.primary', {}, 'Add'))),
      h('p.small.dim', {}, store ? 'Kept until it is paid.' : 'The list lasts as long as the room is open. Screenshot anything worth a coffee.')];
  }

  const views = { daily, match, guess, spin, touch, owe };
  Object.keys(views).forEach((k) => box[k].replaceChildren(...[views[k]()].flat(3).filter(Boolean)));
  return {
    box,
    draw: () => Object.keys(views).forEach((k) => { if (k !== 'touch' || !my) draw(k); }),
    // After a (re)connection, offer whatever the other phone may have missed.
    sync() {
      for (const k of duo.keys()) push(k);
      if (store) { if (sealed) { send({ t: 'm1', list: sealed.list }); give(); } return; }
      if (round && get(`g:${round.id}`).theirs == null) send({ t: 'guess', id: round.id, i: round.i });
      if (sealed) { send({ t: 'm1', list: sealed.list }); give(); }
      for (const x of owes.values()) send({ t: 'owe', x });
    },
    // Someone new sat down (or they left): forget what belonged to the previous guest.
    forget() { duo.clear(); round = null; owes.clear(); ticks.clear(); sealed = theirList = relocked = backTwice = found = spinState = null; wins.me = wins.them = wins.of = 0; Object.keys(views).forEach(draw); },
    // One saved row, on opening the chat or when it changes.
    restore(id, body, data, own) {
      if (id.startsWith('seal:')) {
        const k = id.slice(5, -2);
        if (!/^(day:\d{1,6}|g:[a-z0-9]{6,40})$/.test(k) || body === null) return;
        const d = get(k);
        if (own) { if (d.mine == null && typeof data === 'string') { d.mine = data; d.saved = true; draw(gameOf(k)); } } else {
          if (!d.ready) onDuo({ k, s: 'ready' });
          if (data != null) onDuo({ k, s: 'show', v: data });
        }
      } else if (id.startsWith('round:')) {
        const g = Number.isInteger(data?.i) && GUESSES[data.i], x = str(data?.id, 40);
        if (!g || x === round?.id || !/^[a-z0-9]{6,40}$/.test(x) || !playable([{ topics: [], ...g }]).length) return;
        round = { id: x, i: data.i, ...g }; answer = null; if (!own) tell('guess', `${peerName()} started Guess my answer`); draw('guess');
      } else if (id.startsWith('o:')) onOwe(data, own);
    },
    stop() { clearInterval(beat); clearTimeout(spinTimer); },
    receive(m) {
      switch (m.t) {
        case 'duo': onDuo(m); return true;
        case 'guess': {
          const g = Number.isInteger(m.i) && GUESSES[m.i], id = str(m.id, 40);
          if (!g || id === round?.id || !/^[a-z0-9]{6,40}$/.test(id) || !playable([{ topics: [], ...g }]).length) return true;
          round = { id, i: m.i, ...g }; answer = null; tell('guess', `${peerName()} started Guess my answer`); draw('guess'); return true;
        }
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
          spinTo({ who: m.who, off: Math.max(-30, Math.min(30, Number(m.off) || 0)), text: playable([f]).length ? f.text : 'You get off easy this time.' });
          tell('spin', `${peerName()} spun the bottle`); return true;
        }
        case 'touch': {
          const p = [Number(m.x), Number(m.y)], first = !their;
          their = p.every((v) => v >= 0 && v <= 1) ? p : null; theirAt = Date.now();
          if (their && first) tell('touch', `${peerName()} is reaching out`);
          feel(); setTimeout(feel, 1600); return true;
        }
        case 'owe': onOwe(m.x); return true;
        default: return false;
      }
    },
  };
}
