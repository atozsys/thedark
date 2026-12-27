// Keeps one chat in step with the database: a queue going out, a poll coming in.
// When both phones are connected directly, a "poke" makes it instant.
export function createSync(room, { rows, state, failed, live }) {
  const queue = new Map(); // key -> job; a newer job with the same key replaces the old one
  let running = null, timer, stopped = false, first = true, opened = false, pulling = false, again = false;

  async function flush() {
    if (running) return running;
    running = (async () => {
      while (queue.size) {
        const [key, job] = queue.entries().next().value;
        try {
          if (!opened) { await room.open(); opened = true; }
          await job();
          if (queue.get(key) === job) queue.delete(key);
        } catch (e) {
          if (e.kind === 'offline') { if (!stopped) state(false); return; }
          if (queue.get(key) === job) queue.delete(key);
          failed(key, e);
          if (e.kind === 'signedout') return;
        }
      }
    })().finally(() => { running = null; });
    return running;
  }
  async function pull() {
    if (stopped) return;
    if (pulling) { again = true; return; }
    pulling = true; clearTimeout(timer);
    try {
      if (!opened) { await room.open(); opened = true; }
      let more;
      do {
        const r = await room.since();
        if (stopped) return;
        rows(r.rows, first); r.done(); first = false; more = r.more;
      } while (more);
      state(true);
      if (queue.size) flush();
    } catch (e) { if (!stopped) { state(false, e); if (e.kind === 'access') opened = false; } } finally {
      pulling = false;
      if (!stopped) { if (again) { again = false; pull(); } else timer = setTimeout(pull, document.hidden ? 15000 : live() ? 8000 : 2500); }
    }
  }
  const wake = () => { if (!document.hidden) pull(); };
  document.addEventListener('visibilitychange', wake); addEventListener('online', wake);
  pull();
  return {
    do(key, job) { queue.delete(key); queue.set(key, job); return flush(); },
    drop(test) { for (const k of [...queue.keys()]) if (test(k)) queue.delete(k); },
    pull, pending: () => queue.size,
    // Whatever is still queued keeps going after the chat is closed.
    stop() { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); removeEventListener('online', wake); },
  };
}
