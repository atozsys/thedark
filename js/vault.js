// Studio data: kept on this device only, encrypted with the studio passcode.
// Holds room setups, custom questions/cards and prefilled answers. Never chats.
const KEY = 'slam.studio';
const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)));
const un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(pass, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 310000 }, k,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export const exists = () => !!localStorage.getItem(KEY);
export const reset = () => localStorage.removeItem(KEY);

export async function open(pass) {
  const raw = localStorage.getItem(KEY);
  const box = raw && JSON.parse(raw);
  const salt = box ? un(box.s) : crypto.getRandomValues(new Uint8Array(16));
  const key = await derive(pass, salt);
  let data = { rooms: [], questions: [], cards: [], answers: {}, name: '' };
  if (box) {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(box.i) }, key, un(box.d)); // throws if wrong
    data = { ...data, ...JSON.parse(new TextDecoder().decode(plain)) };
  }
  return {
    data,
    async save() {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)));
      localStorage.setItem(KEY, JSON.stringify({ s: b64(salt), i: b64(iv), d: btoa(Array.from(new Uint8Array(d), (c) => String.fromCharCode(c)).join('')) }));
    },
  };
}
