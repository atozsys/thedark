// Secret match without spilling the ticks. Both sides lock their ticks with a
// private number, then lock each other's; only equal ticks end up equal
// (Diffie-Hellman private set intersection). Lists are padded with random
// entries, so not even the number of ticks shows.
const P = BigInt('0xffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3be39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa051015728e5a8aacaa68ffffffffffffffff'); // RFC 3526, 2048-bit
const hex = (u) => Array.from(u, (b) => b.toString(16).padStart(2, '0')).join('');
const random = (n) => BigInt('0x' + hex(crypto.getRandomValues(new Uint8Array(n))));
function pow(b, e) { let r = 1n; b %= P; while (e > 0n) { if (e & 1n) r = r * b % P; b = b * b % P; e >>= 1n; } return r; }
async function point(room, item) {
  let s = '';
  for (let i = 0; i < 9; i++) s += hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${room}|${item}|${i}`))));
  return pow(BigInt('0x' + s), 2n);
}
const valid = (list) => Array.isArray(list) && list.length <= 40 && list.every((x) => typeof x === 'string' && /^[0-9a-f]{1,512}$/.test(x) && BigInt('0x' + x) > 1n && BigInt('0x' + x) < P - 1n);

export async function lock(room, ticks, size) {
  const key = random(32) | 1n;
  const rows = await Promise.all(ticks.map(async (id) => ({ id, v: pow(await point(room, id), key) })));
  while (rows.length < size) rows.push({ id: null, v: pow(random(256), 2n) });
  const order = new Uint32Array(rows.length);
  crypto.getRandomValues(order);
  const mixed = rows.map((r, i) => [order[i], r]).sort((a, b) => a[0] - b[0]).map(([, r]) => r);
  return open(key, mixed);
}
// Lets a sealed match wait for days: kept on this phone only.
export function revive(x) {
  try { return open(BigInt('0x' + x.key), x.mixed.map(([id, v]) => ({ id, v: BigInt('0x' + v) }))); } catch { return null; }
}
function open(key, mixed) {
  return {
    saved: { key: key.toString(16), mixed: mixed.map((r) => [r.id, r.v.toString(16)]) },
    list: mixed.map((r) => r.v.toString(16)),
    relock: (theirs) => (valid(theirs) ? theirs.map((x) => pow(BigInt('0x' + x), key).toString(16)) : null),
    // mineTwice: my list after they locked it too. theirsTwice: theirs after I did.
    matches: (mineTwice, theirsTwice) => { const s = new Set(theirsTwice); return mixed.filter((r, i) => r.id && s.has(mineTwice[i])).map((r) => r.id); },
  };
}
