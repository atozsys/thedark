// The slambook. An index of pages, one question on each. A page opens as soon as
// both people have answered it.
import { CHAPTERS, REACTS, zodiac } from './book.js';
import { h, str, toast, sheet, dismiss, closeBtn, confirmBox, pick } from './ui.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PNG = /^data:image\/png;base64,[A-Za-z0-9+/=]{20,60000}$/;

// store(id, data) saves in the database; without it, send() trades answers directly.
// Every question is a page of its own, sealed until both have answered that page: rows "seal:sp.chapter.question:side".
// Chapters used to be sealed as a whole ("seal:sb.chapter:side"). Those rows are still read, and topped up so both phones can open them.
export function createSlam({ name, level, skips = () => false, unlock = () => {}, store, wipe, send, talk, shower, tell, draft, rid, who, loading = () => false }) {
  const box = h('div.slam'), them = who === 'h' ? 'g' : 'h';
  let extra = null, at = null, cover = null, editing = false, flip = '', told = {};
  const mine = new Map(), theirs = new Map(), ready = new Set(); // page -> answer; pages they have answered
  const oldMine = new Map(), oldTheirs = new Map(); // the same, per chapter, from before
  const drafts = new Map(), seen = new Set();
  const reacts = new Map(); // "chapter.question.side" -> emoji put on that side's answer
  const asks = new Map(); // question id -> { id, by, q, a }
  const say = (q) => q.split('{n}').join(name());
  const PAGE = /^\w{1,12}\.\w{1,20}$/;

  const my = (k) => { const [c, q] = k.split('.'); return mine.get(k) || (mine.has(k) ? '' : oldMine.get(c)?.[q]) || ''; };
  const their = (k) => { const [c, q] = k.split('.'); return theirs.get(k) || oldTheirs.get(c)?.a?.[q] || ''; };
  // An old sealed chapter does not say which questions they skipped, so all of it counts as answered until it opens.
  const isReady = (k) => { const o = oldTheirs.get(k.split('.')[0]); return ready.has(k) || !!their(k) || !!(o && !o.a); };
  const opened = (k) => !!my(k) && !!their(k);
  const used = (c) => c.qs.some((q) => my(`${c.id}.${q.id}`) || ready.has(`${c.id}.${q.id}`)) || oldTheirs.has(c.id);
  const chapters = () => [...(extra ? [extra] : []), ...CHAPTERS.filter((c) => ((c.level || 0) <= level() && !skips(c)) || used(c))];
  const locked = () => CHAPTERS.filter((c) => (c.level || 0) > level() && !skips(c) && !used(c));
  // Every page in the book, numbered.
  const pages = () => chapters().flatMap((c) => c.qs.map((q) => ({ k: `${c.id}.${q.id}`, c, q }))).map((p, i) => ({ ...p, n: i + 1 }));
  const stateOf = (k) => (opened(k) ? (seen.has(k) ? 'open' : 'new') : my(k) ? 'wait' : isReady(k) ? 'turn' : 'blank');

  let knownBook = false;
  try {
    const d = draft.load();
    if (d?.v === 2) { knownBook = true; for (const [k, v] of Object.entries(d.d || {})) drafts.set(k, str(v, 600)); for (const k of d.seen || []) seen.add(k); }
    else for (const [c, l] of Object.entries(d || {})) if (l && typeof l === 'object') for (const [q, v] of Object.entries(l)) if (v && typeof v === 'string') drafts.set(`${c}.${q}`, v);
  } catch { /* start fresh */ }
  const saveDraft = () => draft.save({ v: 2, d: Object.fromEntries(drafts), seen: [...seen] });
  // On a phone that has never shown this book, what is already open is not news.
  const settle = () => { if (loading() && !knownBook) for (const p of pages()) if (opened(p.k)) seen.add(p.k); };

  // ---------- drawing ----------
  const typing = () => box.contains(document.activeElement) && document.activeElement.matches('textarea, input');
  function draw(force) {
    if (!force && typing()) return;
    if (!force && box.querySelector('canvas')) return; // a half-drawn signature
    const p = at && at !== 'asks' && pages().find((x) => x.k === at);
    box.replaceChildren(...(at === 'asks' ? asksView() : p ? pageView(p) : indexView()).filter(Boolean));
    flip = '';
    if (!knownBook && !loading()) { knownBook = true; saveDraft(); }
    cover?.();
  }
  const go = (k, dir = 'on') => { at = k; editing = false; flip = dir; draw(true); box.closest('.pane')?.scrollTo(0, 0); };
  const back = () => h('button.plain.back', { onclick: () => go(null) }, '← Index');
  const same = (q, a, b) => (q.t === 'rate' ? Math.max(0, 1 - Math.abs(a - b) / 5) : +(a === b));
  function overall() { let s = 0, o = 0; for (const p of pages()) if (opened(p.k) && ['pick', 'ab', 'rate'].includes(p.q.t)) { o++; s += same(p.q, my(p.k), their(p.k)); } return o >= 4 ? Math.round(s / o * 100) : null; }
  function counts() {
    const l = pages().map((p) => stateOf(p.k)), n = (...x) => l.filter((s) => x.includes(s)).length;
    return { mine: n('wait', 'open', 'new'), open: n('open', 'new'), fresh: n('new'), wait: n('wait'), all: l.length, turn: n('turn') + todo().length, match: overall() };
  }
  const todo = () => [...asks.values()].filter((x) => x.by !== who && x.a == null && x.q);
  const NOTE = { new: () => 'New answer', turn: () => 'Your turn', wait: () => 'Waiting', open: () => 'Read', blank: () => '' };
  const line = (p) => { const s = stateOf(p.k); return h(`button.line.${s}`, { onclick: () => go(p.k) }, h('span.no', {}, String(p.n)), h('span.ask', {}, say(p.q.q)), h('span.mark', {}, NOTE[s]())); };
  function indexView() {
    const n = counts(), all = pages(), by = (s) => all.filter((p) => stateOf(p.k) === s), due = todo();
    const top = (cls, title, note, rows) => rows.length ? h(`section.stick.${cls}`, {}, h('h3', {}, title), h('p', {}, note), rows) : null;
    const pinned = [
      top('new', 'Just opened', `${name()} answered too. Read it.`, by('new').map(line)),
      top('turn', 'Your turn', `${name()} has answered these. Answer one and you see theirs right away.`, [...due.map((x) => h('button.line.turn', { onclick: () => reply(x) }, h('span.no', {}, '?'), h('span.ask', {}, x.q), h('span.mark', {}, 'Asked you'))), ...by('turn').map(line)]),
      top('wait', `Waiting for ${name()}`, 'You have answered. These open when they do.', by('wait').map(line)),
    ];
    return [h('div.bookcover', {}, h('div.spine'), h('p.tag', {}, 'Private. Keep out.'), h('h1', {}, `${name()} & you`), h('p', {}, n.match != null ? `${n.match}% alike so far` : 'The slambook'),
      h('progress.inkbar', { max: n.all, value: n.open, 'aria-label': `${n.open} of ${n.all} pages open` }), h('small', {}, `${n.open} of ${n.all} pages open`)),
    h('div.notebook', {}, h('h2', {}, 'Index'), ...pinned.filter(Boolean),
      ...chapters().map((c) => { const l = all.filter((p) => p.c.id === c.id && ['blank', 'open'].includes(stateOf(p.k))); return l.length ? h('section.part', {}, h('h3', {}, h(`span.art.${c.art}`), c.name), l.map(line)) : null; }).filter(Boolean),
      h('section.part', {}, h('h3', {}, h('span.art.neon'), 'Ask me anything'), h('button.line', { onclick: () => go('asks') }, h('span.no', {}, '?'), h('span.ask', {}, `Write your own question for ${name()}`), h('span.mark', {}, asks.size ? String(asks.size) : ''))),
      locked().length ? h('section.part.shut', {}, h('h3', {}, h('span.art.cuffs'), 'Taped shut'), locked().map((c) => h('button.line', { onclick: unlock }, h('span.no', {}, '18+'), h('span.ask', {}, c.name), h('span.mark', {}, `${c.qs.length} pages`)))) : null)];
  }
  function put(k, bulk = false) {
    const [c] = k.split('.');
    if (!store) { send({ t: 'sp', k, s: 'ready', b: bulk }); if (ready.has(k)) send({ t: 'sp', k, s: 'show', v: my(k) }); return; }
    store(`seal:sp.${k}`, { v: my(k) });
    if (oldMine.has(c) || oldTheirs.has(c)) { const ch = CHAPTERS.find((x) => x.id === c); if (ch) store(`seal:sb.${c}`, Object.fromEntries(ch.qs.map((q) => [q.id, my(`${c}.${q.id}`)]).filter(([, v]) => v))); }
  }
  function answer(p, v) {
    if (!v) return toast(p.q.t === 'sign' ? 'Sign first' : 'Write something first');
    const was = isReady(p.k), first = !my(p.k);
    mine.set(p.k, v); drafts.delete(p.k); editing = false; if (was) seen.add(p.k); saveDraft(); put(p.k);
    // One line in the chat now and then, not one for every page.
    const type = was ? 'slam-done' : 'slam';
    if (first && Date.now() - (told[type] || 0) > 6e5) { told[type] = Date.now(); tell(type, `#${p.k}`); }
    if (opened(p.k)) shower();
    flip = 'on'; draw(true);
  }
  function erase(p) {
    const [c, q] = p.k.split('.'), o = oldMine.get(c);
    mine.delete(p.k); seen.delete(p.k); saveDraft();
    if (o) { delete o[q]; if (store) { if (Object.values(o).some(Boolean)) store(`seal:sb.${c}`, o); else { oldMine.delete(c); wipe(`seal:sb.${c}:${who}`); } } }
    if (store) wipe(`seal:sp.${p.k}:${who}`); else send({ t: 'sp', k: p.k, s: 'wipe' });
    go(null);
  }
  function pageView(p) {
    const { k, c, q, n } = p, all = pages(), s = stateOf(k), i = n - 1;
    if (s === 'new') { seen.add(k); saveDraft(); }
    // Where to go next: whatever they are waiting for, then the next empty page.
    const rest = [...all.slice(i + 1), ...all.slice(0, i)], next = rest.find((x) => stateOf(x.k) === 'new') || rest.find((x) => stateOf(x.k) === 'turn') || rest.find((x) => stateOf(x.k) === 'blank');
    const turn = h('div.row.nav.flips', {}, h('button', { disabled: !i, 'aria-label': 'Previous page', onclick: () => go(all[i - 1].k, 'off') }, '‹'), next && (my(k) && !editing) ? h('button.primary', { onclick: () => go(next.k) }, stateOf(next.k) === 'turn' ? `Next: ${name()} is waiting` : 'Next page') : h('span.grow'), h('button', { disabled: n === all.length, 'aria-label': 'Next page', onclick: () => go(all[n].k) }, '›'));
    const sheet_ = (...kids) => h(`div.paper.leaf${flip ? `.${flip}` : ''}`, {}, h('span.tape'), h(`span.art.${c.art}`), h('p.tag', {}, `${c.name} · page ${n} of ${all.length}`), h('h2', {}, say(q.q)), ...kids);
    if (my(k) && !editing) {
      if (opened(k)) return [back(), sheet_(side(p, them), side(p, who), ['pick', 'ab', 'rate'].includes(q.t) && my(k) === their(k) ? h('p.stamp', {}, 'Same!') : null), turn, h('button.plain', { onclick: () => confirmBox('Erase your answer?', 'It goes for both of you, and the page seals again.', 'Erase', () => erase(p)) }, 'Erase my answer')];
      return [back(), sheet_(side(p, who), h('p.sealed', {}, isReady(k) && !oldTheirs.has(c.id) ? `Opening ${name()}'s answer...` : `Sealed. ${name()}'s answer shows here once they write one.`)), turn, h('button.plain', { onclick: () => { editing = true; draw(true); } }, 'Change my answer')];
    }
    const [ctl, read] = field(q, my(k) || drafts.get(k) || '', (v) => answer(p, v), (v) => { if (v) drafts.set(k, v); else drafts.delete(k); saveDraft(); });
    return [back(), sheet_(isReady(k) ? h('p.sealed.has', {}, `${name()} has answered. Yours opens it.`) : null, ctl, read && h('button.primary.wide', { onclick: () => answer(p, read()) }, isReady(k) ? `Save and see ${name()}'s answer` : 'Save my answer')), turn];
  }
  function side(p, whose) {
    const isMe = whose === who, v = isMe ? my(p.k) : their(p.k), k = `${p.k}.${whose}`, e = reacts.get(k);
    return h(`div.written${isMe ? '.mine' : ''}`, {}, h('small', {}, isMe ? 'You' : name()), h('div.ink', {}, show(p.q, v)),
      !isMe ? h('div.under', {}, REACTS.map((x) => h('button', { className: e === x ? 'on' : '', 'aria-label': `React ${x}`, onclick: () => { const y = e === x ? '' : x; reacts.set(k, y); if (store) store(`sr:${k}`, { e: y }); else send({ t: 'sbr', k, e: y }); draw(true); } }, x)),
        p.q.t !== 'sign' && h('button.plain', { onclick: () => talk(`${say(p.q.q)} ${str(v, 300)}`) }, 'Reply')) : e ? h('span.got', {}, e) : null);
  }
  // Returns the control, and a reader when it needs a Next button.
  function field(q, v, next, keep) {
    const choose = (list, cls) => h(`div.${cls}`, {}, list.map((o) => h('button', { className: v === o ? 'on' : '', 'aria-pressed': String(v === o), onclick: () => next(o) }, o)));
    if (q.t === 'pick') return [choose(q.o, 'options'), null];
    if (q.t === 'ab') return [choose(q.o, 'versus'), null];
    if (q.t === 'rate') return [h('div', {}, h('div.score', {}, Array.from({ length: 10 }, (_, n) => h('button', { className: +v === n + 1 ? 'on' : '', 'aria-label': `${n + 1} out of 10`, onclick: () => next(String(n + 1)) }, String(n + 1)))), h('div.ends', {}, h('span', {}, q.lo), h('span', {}, q.hi))), null];
    if (q.t === 'date') {
      const [d0, m0] = v.split(' '), m = h('select', { 'aria-label': 'Month' }, MONTHS.map((x) => h('option', { value: x, selected: x === m0 }, x))), d = h('select', { 'aria-label': 'Day' }, Array.from({ length: 31 }, (_, k) => h('option', { value: k + 1, selected: +d0 === k + 1 }, String(k + 1))));
      return [h('div.row', {}, h('div.grow', {}, d), h('div.grow', {}, m)), () => `${Math.min(+d.value, new Date(2024, MONTHS.indexOf(m.value) + 1, 0).getDate())} ${m.value}`];
    }
    if (q.t === 'sign') return signature(v);
    const t = h('textarea', { value: v, maxLength: 600, rows: 3, 'aria-label': say(q.q), placeholder: 'Write here', oninput: () => keep(t.value.trim()) });
    return [h('div', {}, t, q.tips?.length ? h('div.chips', {}, q.tips.map((x) => h('button', { type: 'button', onclick: () => { t.value = t.value ? `${t.value}, ${x}` : x; keep(t.value); } }, x))) : null), () => t.value.trim()];
  }
  function signature(v) {
    const cv = h('canvas', { width: 480, height: 200, 'aria-label': 'Draw your signature', role: 'img' }), g = cv.getContext('2d');
    let on = false, used = false;
    g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#d11f45';
    if (PNG.test(v)) { const i = new Image(); i.onload = () => { g.drawImage(i, 0, 0); used = true; }; i.src = v; }
    const p = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 480, (e.clientY - r.top) / r.height * 200]; };
    cv.addEventListener('pointerdown', (e) => { on = used = true; try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ } g.beginPath(); g.moveTo(...p(e)); g.lineTo(p(e)[0] + 0.1, p(e)[1]); g.stroke(); });
    cv.addEventListener('pointermove', (e) => { if (on) { g.lineTo(...p(e)); g.stroke(); } });
    for (const x of ['pointerup', 'pointercancel']) cv.addEventListener(x, () => { on = false; });
    return [h('div.signbox', {}, cv, h('button.plain', { type: 'button', onclick: () => { g.clearRect(0, 0, 480, 200); used = false; } }, 'Clear')), () => { if (!used) return ''; const d = cv.toDataURL('image/png'); return PNG.test(d) ? d : ''; }];
  }
  function show(q, v) {
    if (!v) return h('em', {}, 'left blank');
    if (q.t === 'sign') return PNG.test(v) ? h('img.sig', { src: v, alt: 'Signature' }) : h('em', {}, 'left blank');
    if (q.t === 'rate') { const n = Math.max(1, Math.min(10, Math.trunc(+v) || 1)); return h('div.bar10', {}, h('b', {}, `${n}/10`), h('progress', { max: 10, value: n })); }
    if (q.t === 'date') { const [d, m] = String(v).split(' '), i = MONTHS.indexOf(m); return i < 0 ? str(v, 40) : `${str(v, 20)}, ${zodiac(i + 1, +d || 1)}`; }
    return str(v, 600);
  }
  // ---------- questions you write yourselves ----------
  const keepAsk = (x) => { asks.set(x.id, x); if (store) store(x.by === who ? `sq:${x.id}` : `sa:${x.id}`, x.by === who ? { q: x.q } : { a: x.a }); else send({ t: 'sbq', x }); };
  function asksView() {
    const t = h('input', { maxLength: 200, placeholder: `Something you want to know about ${name()}`, 'aria-label': 'Your question' });
    const l = [...asks.values()].reverse();
    return [back(), h('div.paper.leaf', {}, h('span.tape'), h('h2', {}, 'Ask me anything'), h('p', {}, 'Write a question. The answer stays in the book.'), h('form', { onsubmit: (e) => { e.preventDefault(); const q = t.value.trim(); if (!q) return; keepAsk({ id: rid(10), by: who, q, a: null }); tell('ask'); toast('Asked'); draw(true); } }, t, h('p', {}), h('button.primary', {}, 'Ask'))),
      ...l.map((x) => h('div.paper.slip', {}, h('h3', {}, x.q), x.a != null ? h(`div.written${x.by === who ? '' : '.mine'}`, {}, h('small', {}, x.by === who ? name() : 'You'), h('div.ink', {}, x.a))
        : x.by === who ? h('p.dim', {}, `Waiting for ${name()}`) : h('button.primary', { onclick: () => reply(x) }, 'Answer')))];
  }
  function reply(x) {
    const t = h('textarea', { maxLength: 600, 'aria-label': x.q });
    sheet(h('h2', {}, x.q), t, h('p', {}), h('button.primary.wide', { onclick: () => { const a = t.value.trim(); if (!a) return toast('Write something first'); dismiss(); keepAsk({ ...x, a }); tell('ask-done'); draw(true); } }, 'Answer'), closeBtn('Later'));
    t.focus();
  }

  // ---------- from the other side ----------
  const okAnswer = (v) => (typeof v === 'string' && (v.length <= 600 || PNG.test(v)) ? v : '');
  const clean = (a) => Object.fromEntries(Object.entries(a && typeof a === 'object' ? a : {}).slice(0, 60).map(([k, v]) => [str(k, 20), okAnswer(v)]));
  const known = (k) => { const [c, q] = k.split('.'); return c === 'x' ? /^c\d{1,2}$/.test(q) : CHAPTERS.some((x) => x.id === c && x.qs.some((y) => y.id === q)); };
  function theirsIs(k, there, v) {
    const was = opened(k);
    if (there) ready.add(k); else ready.delete(k);
    if (v) theirs.set(k, v); else theirs.delete(k);
    settle();
    if (!was && opened(k)) { if (at === k) { seen.add(k); saveDraft(); flip = 'on'; } shower(); }
    draw();
  }
  return {
    box, draw, counts, home: () => go(null), openAsks: () => go('asks'),
    // From a line in the chat: "#chapter.question", or a chapter's name in older ones.
    openPage: (x) => { const k = str(x, 40).slice(1); go(pages().some((p) => p.k === k) ? k : null); },
    onCover: (f) => { cover = f; },
    custom(list) { extra = list.length ? { id: 'x', name: 'Just for you', art: 'envelope', line: 'Written by hand.', qs: list.map((q, i) => text2(`c${i}`, q)) } : null; draw(); },
    prefill(a) { for (const p of pages()) if (a[p.q.id]) mine.set(p.k, a[p.q.id]); draw(); },
    // Saved rows from the database.
    restore(id, body, data, own) {
      const [kind, k] = id.split(':');
      if (kind === 'seal' && k.startsWith('sp.')) {
        const p = k.slice(3);
        if (!PAGE.test(p) || !known(p)) return;
        if (!own) return theirsIs(p, body !== null, okAnswer(data?.v));
        const v = okAnswer(data?.v);
        if (body === null) mine.delete(p); else if (v) mine.set(p, v);
        settle();
      } else if (kind === 'seal') { // a whole chapter, from before
        const c = k.slice(3);
        if (!CHAPTERS.some((x) => x.id === c)) return;
        const m = own ? oldMine : oldTheirs;
        if (body === null) m.delete(c); else if (own) { if (data) m.set(c, clean(data)); } else m.set(c, { a: data ? clean(data) : null });
        settle();
      } else if (kind === 'sr') { if (/^\w{1,12}\.\w{1,20}\.[hg]$/.test(k)) reacts.set(k, REACTS.includes(data?.e) ? data.e : ''); } else if (kind === 'sq') { if (!data?.q || (!asks.has(k) && asks.size > 300)) return; const x = asks.get(k) || { a: null }; asks.set(k, { ...x, id: k, by: own ? who : them, q: str(data.q, 200) }); } else if (kind === 'sa' && data?.a) { const x = asks.get(k) || { id: k, by: own ? them : who, q: '' }; asks.set(k, { ...x, a: str(data.a, 600) }); }
      draw();
    },
    // Straight from the other phone, in rooms without an account.
    receive(m) {
      if (m.t === 'sp') {
        const k = str(m.k, 40);
        if (!PAGE.test(k) || !known(k)) return true;
        if (m.s === 'wipe') theirsIs(k, false, '');
        else if (m.s === 'show') { if (my(k)) theirsIs(k, true, okAnswer(m.v)); }
        else { const news = !ready.has(k); theirsIs(k, true, theirs.get(k)); if (my(k)) send({ t: 'sp', k, s: 'show', v: my(k) }); else if (news && !m.b) toast(`${name()} answered a slambook page. Your turn.`); }
        return true;
      }
      if (m.t === 'sbr') { if (/^\w{1,12}\.\w{1,20}\.[hg]$/.test(m.k)) { reacts.set(m.k, REACTS.includes(m.e) ? m.e : ''); draw(); } return true; }
      if (m.t === 'sbq') { const x = m.x || {}, id = str(x.id, 20), old = asks.get(id); if (!/^[a-z0-9]{6,20}$/.test(id) || !str(x.q, 200)) return true; asks.set(id, { id, by: old ? old.by : x.by === 'h' ? 'h' : 'g', q: old ? old.q : str(x.q, 200), a: x.a == null ? old?.a ?? null : str(x.a, 600) }); if (!old) toast(`${name()} asked you something in the slambook`); draw(); return true; }
      return false;
    },
    sync() { for (const k of mine.keys()) put(k, true); for (const x of asks.values()) send({ t: 'sbq', x }); },
    forget() { ready.clear(); theirs.clear(); oldTheirs.clear(); seen.clear(); asks.clear(); reacts.clear(); draw(true); },
  };
}
const text2 = (id, q) => ({ id, q, t: 'text', tips: [] });
export const PREFILL = CHAPTERS.flatMap((c) => c.qs.filter((q) => q.t === 'text').slice(0, 3));
