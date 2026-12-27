// Friends live in this browser until its site data is cleared. We keep just
// enough to reopen the same room (names, room, PIN). Never messages.
const KEY = 'dark.friends';
const KEEP = ['room', 'role', 'host', 'name', 'pin', 'cid', 'intro', 'theme', 'questions'];

export function all() {
  try {
    const l = JSON.parse(localStorage.getItem(KEY));
    return (Array.isArray(l) ? l : []).filter((f) => f && /^[a-z0-9]{8,32}$/.test(f.room) && f.pin && ['host', 'guest'].includes(f.role)).sort((a, b) => (b.used || 0) - (a.used || 0));
  } catch { return []; }
}
const write = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch { return false; } };
export const find = (room) => all().find((f) => f.room === room);
export const save = (o, friend) => write([...all().filter((f) => f.room !== o.room), { ...Object.fromEntries(KEEP.map((k) => [k, o[k]])), friend, used: Date.now() }]);
export const remove = (room) => write(all().filter((f) => f.room !== room));
export const entry = (f) => Object.fromEntries(KEEP.map((k) => [k, f[k]]));
