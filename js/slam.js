// The slambook. Each chapter is sealed until both people have finished it,
// then both sides open together.
import { CHAPTERS, REACTS, zodiac } from './book.js';
import { h, str, toast, sheet, dismiss, closeBtn, confirmBox, pick } from './ui.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PNG = /^data:image\/png;base64,[A-Za-z0-9+/=]{20,60000}$/;

// store(id, data, loud) saves in the database; without it, send() trades answers directly.
export function createSlam({ name, level, skips = () => false, unlock = () => {}, store, wipe, send, talk, shower, tell, draft, rid, who }) {
  const box = h('div.slam'), them = who === 'h' ? 'g' : 'h';
  let extra = null, at = null, step = 0, page = null, cover = null;
  const state = new Map(); // chapter -> { a: my answers, done, ready, theirs }
  const get = (c) => { if (!state.has(c)) state.set(c, { a: {}, done: false, ready: false, theirs: null }); return state.get(c); };
  const reacts = new Map(); // "chapter.question.side" -> emoji put on that side's answer
  const asks = new Map(); // question id -> { id, by, q, a }
  const say = (q) => q.split('{n}').join(name());
  const chapters = () => [...(extra ? [extra] : []), ...CHAPTERS.filter((c) => ((c.level || 0) <= level() && !skips(c)) || get(c.id).done || get(c.id).theirs)];
  const locked = () => CHAPTERS.filter((c) => (c.level || 0) > level() && !skips(c) && !get(c.id).done && !get(c.id).theirs);
  const chapter = (id) => chapters().find((c) => c.id === id);
  const open = (c) => { const s = get(c.id); return s.done && !!s.theirs; };
  try { for (const [c, a] of Object.entries(draft.load() || {})) if (a && typeof a === 'object') get(c).a = a; } catch { /* start fresh */ }
  const saveDraft = () => draft.save(Object.fromEntries([...state].filter(([, s]) => !s.done && Object.keys(s.a).length).map(([c, s]) => [c, s.a])));

  // ---------- drawing ----------
  const typing = () => box.contains(document.activeElement) && document.activeElement.matches('textarea, input');
  function draw(force) {
    if (!force && typing()) return;
    box.replaceChildren(...(at === 'asks' ? asksView() : at && chapter(at) ? chapterView(chapter(at)) : coverView()).filter(Boolean));
    cover?.();
  }
  const go = (id) => { at = id; step = 0; page = null; draw(true); box.closest('.pane')?.scrollTo(0, 0); };
  const back = (label, to) => h('button.plain.back', { onclick: () => go(to) }, `← ${label}`);
  function match(c) {
    const s = get(c.id); let same = 0, of = 0;
    for (const q of c.qs) { const a = s.a[q.id], b = s.theirs?.[q.id]; if (q.t === 'text' || q.t === 'sign' || q.t === 'date' || !a || !b) continue; of++; same += q.t === 'rate' ? Math.max(0, 1 - Math.abs(a - b) / 5) : a === b; }
    return of ? [same, of] : null;
  }
  function overall() { let s = 0, o = 0; for (const c of chapters()) if (open(c)) { const m = match(c); if (m) { s += m[0]; o += m[1]; } } return o >= 4 ? Math.round(s / o * 100) : null; }
  function counts() { const l = chapters(); return { mine: l.filter((c) => get(c.id).done).length, open: l.filter(open).length, all: l.length, turn: l.filter((c) => get(c.id).ready && !get(c.id).done).length, match: overall() }; }
  function coverView() {
    const n = counts(), list = chapters(), next = list.find((c) => get(c.id).ready && !get(c.id).done) || list.find((c) => !get(c.id).done);
    return [h('div.bookcover', {}, h('div.spine'), h('p.tag', {}, 'Private. Keep out.'), h('h1', {}, `${name()} & you`), h('p', {}, n.match != null ? `${n.match}% alike so far` : 'The slambook'),
      h('div.meter', { role: 'img', 'aria-label': `${n.open} of ${n.all} chapters open` }, list.map((c) => h('i', { className: open(c) ? 'full' : get(c.id).done ? 'half' : '' }))),
      next && h('button.primary', { onclick: () => go(next.id) }, get(next.id).ready ? `${name()} is waiting: ${next.name}` : n.mine ? 'Continue' : 'Start writing')),
    h('div.chapters', {}, list.map((c, i) => {
      const s = get(c.id), left = c.qs.filter((q) => !(q.id in s.a)).length;
      return h(`button.chapter.k${i % 6}`, { onclick: () => go(c.id) }, h(`span.art.${c.art}`), h('b', {}, c.name), h('small', {}, open(c) ? 'Open. Read it.' : s.done ? `Sealed. Waiting for ${name()}` : s.ready ? 'Your turn' : left < c.qs.length ? `${left} left` : `${c.qs.length} pages`), open(c) ? h('i.dotnew') : null);
    }), locked().map((c) => h('button.chapter.locked', { onclick: unlock }, h(`span.art.${c.art}`), h('b', {}, c.name), h('small', {}, 'Locked. Opens at spice level 18+'))), h('button.chapter.k5', { onclick: () => go('asks') }, h('span.art.neon'), h('b', {}, 'Ask me anything'), h('small', {}, [...asks.values()].some((x) => x.by !== who && x.a == null) ? 'You have a question' : 'Write your own')))];
  }
  function finish(c) {
    const s = get(c.id);
    if (!Object.values(s.a).some(Boolean)) return toast('Answer at least one page first');
    s.done = true; step = 0; saveDraft(); put(c.id);
    tell(s.ready ? 'slam-done' : 'slam', c.name);
    if (open(c)) shower();
    draw(true);
  }
  function put(id) {
    const s = get(id);
    if (store) return store(`seal:sb.${id}`, s.a);
    send({ t: 'sb', c: id, s: 'ready' });
    if (s.ready) send({ t: 'sb', c: id, s: 'show', a: s.a });
  }
  function chapterView(c) {
    const s = get(c.id);
    if (open(c)) return readView(c);
    if (s.done) return [back('All chapters', null), h('div.paper', {}, h(`div.art.${c.art}`), h('h2', {}, 'Sealed.'), h('p', {}, `“${c.name}” opens for both of you when ${name()} finishes it too.`)),
      h('div.row', {}, h('button', { onclick: () => { s.done = false; draw(true); } }, 'Change my answers'), h('button.primary', { onclick: () => go(null) }, 'Next chapter'))];
    const i = Math.min(step, c.qs.length - 1), q = c.qs[i], last = i === c.qs.length - 1;
    const set = (v) => { if (v) s.a[q.id] = v; else s.a[q.id] = ''; saveDraft(); };
    const next = (v) => { if (v !== undefined) set(v); page = null; if (last) finish(c); else { step = i + 1; draw(true); } };
    const [ctl, read] = field(q, s.a[q.id] || '', next);
    page = read;
    return [back('All chapters', null), h('div.pages', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': c.qs.length, 'aria-valuenow': i + 1, 'aria-label': c.name }, c.qs.map((x, k) => h('i', { className: k < i ? 'full' : k === i ? 'now' : '' }))),
      h('div.paper.turn', {}, h('p.tag', {}, `${c.name} · ${i + 1} of ${c.qs.length}`), h('h2', {}, say(q.q)), ctl),
      h('div.row.nav', {}, i > 0 && h('button', { onclick: () => { if (page) { const v = page(); if (v) set(v); } step = i - 1; draw(true); } }, 'Back'),
        page && h('button.primary', { onclick: () => next(page()) }, last ? 'Seal this chapter' : 'Next'), h('button.plain', { onclick: () => next('') }, last ? 'Skip and seal' : 'Skip')),
      i === 0 && s.ready ? h('p.small.dim', {}, `${name()} has finished this one. Yours opens it.`) : null];
  }
  // Returns the control, and a reader when it needs a Next button.
  function field(q, v, next) {
    const choose = (list, cls) => h(`div.${cls}`, {}, list.map((o) => h('button', { className: v === o ? 'on' : '', 'aria-pressed': String(v === o), onclick: () => next(o) }, o)));
    if (q.t === 'pick') return [choose(q.o, 'options'), null];
    if (q.t === 'ab') return [choose(q.o, 'versus'), null];
    if (q.t === 'rate') return [h('div', {}, h('div.score', {}, Array.from({ length: 10 }, (_, n) => h('button', { className: +v === n + 1 ? 'on' : '', 'aria-label': `${n + 1} out of 10`, onclick: () => next(String(n + 1)) }, String(n + 1)))), h('div.ends', {}, h('span', {}, q.lo), h('span', {}, q.hi))), null];
    if (q.t === 'date') {
      const [d0, m0] = v.split(' '), m = h('select', { 'aria-label': 'Month' }, MONTHS.map((x) => h('option', { value: x, selected: x === m0 }, x))), d = h('select', { 'aria-label': 'Day' }, Array.from({ length: 31 }, (_, k) => h('option', { value: k + 1, selected: +d0 === k + 1 }, String(k + 1))));
      return [h('div.row', {}, h('div.grow', {}, d), h('div.grow', {}, m)), () => `${Math.min(+d.value, new Date(2024, MONTHS.indexOf(m.value) + 1, 0).getDate())} ${m.value}`];
    }
    if (q.t === 'sign') return signature(v);
    const t = h('textarea', { value: v, maxLength: 600, rows: 3, 'aria-label': say(q.q), placeholder: 'Write here' });
    return [h('div', {}, t, q.tips?.length ? h('div.chips', {}, q.tips.map((x) => h('button', { type: 'button', onclick: () => { t.value = t.value ? `${t.value}, ${x}` : x; } }, x))) : null), () => t.value.trim()];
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
  function readView(c) {
    const s = get(c.id), m = match(c);
    const side = (q, whose) => {
      const v = whose === who ? s.a[q.id] : s.theirs[q.id], k = `${c.id}.${q.id}.${whose}`, e = reacts.get(k), mine = whose === who;
      return h(`div.answer${mine ? '.mine' : ''}`, {}, h('small', {}, mine ? 'You' : name()), h('div', {}, show(q, v)),
        !mine && v ? h('div.under', {}, REACTS.map((x) => h('button', { className: e === x ? 'on' : '', 'aria-label': `React ${x}`, onclick: () => { const y = e === x ? '' : x; reacts.set(k, y); if (store) store(`sr:${k}`, { e: y }); else send({ t: 'sbr', k, e: y }); draw(true); } }, x)),
          q.t !== 'sign' && h('button.plain', { onclick: () => talk(`${say(q.q)} ${str(v, 300)}`) }, 'Reply')) : e ? h('span.got', {}, e) : null);
    };
    return [back('All chapters', null), h('div.paper.head2', {}, h(`div.art.${c.art}`), h('h2', {}, c.name), h('p', {}, m && m[1] > 2 ? `You think alike on ${Math.round(m[0] / m[1] * 100)}% of this.` : c.line)),
      ...c.qs.filter((q) => s.a[q.id] || s.theirs[q.id]).map((q) => h('div.spread', {}, h('h3', {}, say(q.q), s.a[q.id] && ['pick', 'ab', 'rate'].includes(q.t) && s.a[q.id] === s.theirs[q.id] ? h('span.same', {}, 'Same') : null), side(q, them), side(q, who))),
      h('button.plain', { onclick: () => confirmBox('Erase this chapter?', 'Your answers go, for both of you. It seals again until you rewrite it.', 'Erase', () => { Object.assign(s, { a: {}, done: false }); if (store) wipe(`seal:sb.${c.id}:${who}`); else send({ t: 'sb', c: c.id, s: 'wipe' }); go(null); }) }, 'Erase my answers')];
  }
  // ---------- questions you write yourselves ----------
  const keepAsk = (x) => { asks.set(x.id, x); if (store) store(x.by === who ? `sq:${x.id}` : `sa:${x.id}`, x.by === who ? { q: x.q } : { a: x.a }); else send({ t: 'sbq', x }); };
  function asksView() {
    const t = h('input', { maxLength: 200, placeholder: `Something you want to know about ${name()}`, 'aria-label': 'Your question' });
    const l = [...asks.values()].reverse();
    return [back('All chapters', null), h('div.paper', {}, h('h2', {}, 'Ask me anything'), h('p', {}, 'Write a question. The answer stays in the book.'), h('form', { onsubmit: (e) => { e.preventDefault(); const q = t.value.trim(); if (!q) return; keepAsk({ id: rid(10), by: who, q, a: null }); tell('ask'); toast('Asked'); draw(true); } }, t, h('p', {}), h('button.primary', {}, 'Ask'))),
      ...l.map((x) => h('div.spread', {}, h('h3', {}, x.q), x.a != null ? h(`div.answer${x.by === who ? '' : '.mine'}`, {}, h('small', {}, x.by === who ? name() : 'You'), h('div', {}, x.a))
        : x.by === who ? h('p.dim', {}, `Waiting for ${name()}`) : h('button.primary', { onclick: () => reply(x) }, 'Answer')))];
  }
  function reply(x) {
    const t = h('textarea', { maxLength: 600, 'aria-label': x.q });
    sheet(h('h2', {}, x.q), t, h('p', {}), h('button.primary.wide', { onclick: () => { const a = t.value.trim(); if (!a) return toast('Write something first'); dismiss(); keepAsk({ ...x, a }); tell('ask-done'); draw(true); } }, 'Answer'), closeBtn('Later'));
    t.focus();
  }

  // ---------- from the other side ----------
  const clean = (a) => Object.fromEntries(Object.entries(a && typeof a === 'object' ? a : {}).slice(0, 60).map(([k, v]) => [str(k, 20), typeof v === 'string' && (v.length <= 600 || PNG.test(v)) ? v : '']));
  const known = (id) => id === 'x' || CHAPTERS.some((c) => c.id === id);
  function theirsIs(id, ready, a) {
    const s = get(id), was = open({ id });
    s.ready = ready; s.theirs = a ? clean(a) : null;
    if (!was && open({ id })) shower();
    draw();
  }
  return {
    box, draw, counts, home: () => go(null), openChapter: (n) => { const c = chapters().find((x) => x.name === n); go(c ? c.id : null); }, openAsks: () => go('asks'),
    onCover: (f) => { cover = f; },
    custom(list) { extra = list.length ? { id: 'x', name: 'Just for you', art: 'envelope', line: 'Written by hand.', qs: list.map((q, i) => text2(`c${i}`, q)) } : null; draw(); },
    prefill(a) { for (const c of chapters()) { const s = get(c.id); for (const q of c.qs) if (a[q.id]) s.a[q.id] = a[q.id]; if (c.qs.every((q) => s.a[q.id])) s.done = true; } draw(); },
    // Saved rows from the database.
    restore(id, body, data, own) {
      const [kind, k] = id.split(':');
      if (kind === 'seal') {
        const c = k.slice(3);
        if (!known(c)) return;
        if (!own) return theirsIs(c, body !== null, data);
        const s = get(c);
        if (body === null) { if (s.done) { s.done = false; s.a = {}; } } else if (data) { s.a = clean(data); s.done = true; }
      } else if (kind === 'sr') { if (/^\w{1,12}\.\w{1,20}\.[hg]$/.test(k)) reacts.set(k, REACTS.includes(data?.e) ? data.e : ''); } else if (kind === 'sq') { if (!data?.q || (!asks.has(k) && asks.size > 300)) return; const x = asks.get(k) || { a: null }; asks.set(k, { ...x, id: k, by: own ? who : them, q: str(data.q, 200) }); } else if (kind === 'sa' && data?.a) { const x = asks.get(k) || { id: k, by: own ? them : who, q: '' }; asks.set(k, { ...x, a: str(data.a, 600) }); }
      draw();
    },
    // Straight from the other phone, in rooms without an account.
    receive(m) {
      if (m.t === 'sb' && known(m.c)) {
        const s = get(m.c);
        if (m.s === 'wipe') theirsIs(m.c, false, null); else if (m.s === 'show') theirsIs(m.c, true, m.a); else { const news = !s.ready; s.ready = true; if (s.done) send({ t: 'sb', c: m.c, s: 'show', a: s.a }); else if (news) toast(`${name()} sealed “${chapter(m.c)?.name || 'a chapter'}”. Your turn.`); draw(); }
        return true;
      }
      if (m.t === 'sbr') { if (/^\w{1,12}\.\w{1,20}\.[hg]$/.test(m.k)) { reacts.set(m.k, REACTS.includes(m.e) ? m.e : ''); draw(); } return true; }
      if (m.t === 'sbq') { const x = m.x || {}, id = str(x.id, 20), old = asks.get(id); if (!/^[a-z0-9]{6,20}$/.test(id) || !str(x.q, 200)) return true; asks.set(id, { id, by: old ? old.by : x.by === 'h' ? 'h' : 'g', q: old ? old.q : str(x.q, 200), a: x.a == null ? old?.a ?? null : str(x.a, 600) }); if (!old) toast(`${name()} asked you something in the slambook`); draw(); return true; }
      return false;
    },
    sync() { for (const [c, s] of state) if (s.done) put(c); for (const x of asks.values()) send({ t: 'sbq', x }); },
    forget() { for (const s of state.values()) { s.ready = false; s.theirs = null; } asks.clear(); reacts.clear(); draw(true); },
  };
}
const text2 = (id, q) => ({ id, q, t: 'text', tips: [] });
export const PREFILL = CHAPTERS.flatMap((c) => c.qs.filter((q) => q.t === 'text').slice(0, 3));
