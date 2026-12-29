// The Dark: rings a friend's phone when the app is closed.
// Sends an empty push: the phone shows "You have a new message", and no name or
// text ever reaches Google, Apple or Mozilla. It creates its own signing key.
const URL_ = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization' };
const HOSTS = /^https:\/\/(fcm\.googleapis\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;

const rest = (path: string, init: RequestInit = {}) =>
  fetch(`${URL_}/rest/v1/${path}`, { ...init, headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'content-type': 'application/json', ...(init.headers || {}) } });
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text = (o: unknown) => b64(new TextEncoder().encode(JSON.stringify(o)));

async function read() {
  const r = await rest('thedark_config?key=eq.vapid&select=value');
  if (!r.ok) throw new Error('config');
  return (await r.json())[0]?.value;
}
async function keys() {
  let v = await read();
  if (!v) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const value = { pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) };
    // If two calls race, the first one stored wins.
    await rest('thedark_config', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' }, body: JSON.stringify({ key: 'vapid', value }) });
    v = await read();
  }
  return v;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const say = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });
  try {
    const v = await keys();
    if (req.method === 'GET') return say({ key: v.pub });
    const { token, to } = await req.json();
    const r = await rest('rpc/thedark_targets', { method: 'POST', body: JSON.stringify({ p_token: String(token), p_to: String(to) }) });
    if (!r.ok) return say({ error: 'no access' }, 403);
    const ends: string[] = (await r.json()).filter((e: string) => HOSTS.test(e));
    const key = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    let sent = 0;
    await Promise.all(ends.map(async (end) => {
      const head = `${text({ typ: 'JWT', alg: 'ES256' })}.${text({ aud: new URL(end).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://atozsys.github.io/thedark/' })}`;
      const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head));
      const res = await fetch(end, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', Topic: 'dark', Authorization: `vapid t=${head}.${b64(sig)}, k=${v.pub}` } });
      if (res.status === 404 || res.status === 410) await rest('rpc/thedark_undevice', { method: 'POST', body: JSON.stringify({ p_endpoint: end }) });
      if (res.ok) sent++;
    }));
    return say({ sent });
  } catch { return say({ error: 'failed' }, 500); }
});
