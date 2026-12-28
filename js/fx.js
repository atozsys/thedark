// Moving scenery: drifting smoke and floating things behind the page (each theme
// has its own), plus short bursts in front of it. Never touches room data.
const img = (n) => { const i = new Image(); i.src = `img/${n}.webp`; return i; };
const glow = (rgb) => {
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  r.addColorStop(0, `rgba(255,255,255,.95)`); r.addColorStop(0.16, `rgba(${rgb},.9)`); r.addColorStop(0.4, `rgba(${rgb},.28)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 96, 96);
  return c;
};
const EMBER = [glow('255,120,40'), glow('255,60,60'), glow('255,170,70')], NEON = [glow('255,46,154'), glow('45,226,255'), glow('160,80,255')];
const pinks = [0, 1, 2, 3].map((k) => img(`pink${k}`));
// drift: what floats by. rise: goes up instead of tumbling down. smoke: tint. burst: what flies out when something happens.
const LOOK = {
  club: { drift: EMBER, rise: true, smoke: '255,190,190', burst: ['devil', 'chilli', 'heart'].map(img) },
  neon: { drift: NEON, rise: true, smoke: '190,90,255', burst: [img('neon'), ...NEON] },
  latex: { drift: [glow('255,40,50'), glow('225,225,240')], rise: true, smoke: '200,200,215', burst: ['cuffs', 'heart'].map(img) },
  satin: { drift: [glow('224,110,255'), glow('255,200,110')], rise: true, smoke: '190,140,255', burst: ['devil', 'aubergine'].map(img) },
  candy: { drift: ['heart', 'cherry', 'peach'].map(img), burst: ['heart', 'cherry', 'peach'].map(img) },
  diary: { drift: pinks, burst: pinks },
};
const look = () => LOOK[document.documentElement.dataset.theme] || LOOK.latex;
const SMOKE = [0, 1, 2].map((k) => img(`smoke${k}`));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rnd = (a, b) => a + Math.random() * (b - a);
const ok = (i) => i instanceof HTMLCanvasElement || (i.complete && i.naturalWidth);
const tints = {};
function tinted(k, rgb) {
  const id = `${k}|${rgb}`;
  if (tints[id]) return tints[id];
  if (!ok(SMOKE[k])) return null;
  const c = document.createElement('canvas'); c.width = c.height = 448;
  const g = c.getContext('2d'); g.drawImage(SMOKE[k], 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = `rgb(${rgb})`; g.fillRect(0, 0, 448, 448);
  return (tints[id] = c);
}

const back = document.querySelector('#scene'), front = document.querySelector('#burst');
const ctxB = back.getContext('2d'), ctxF = front.getContext('2d');
let W = 0, H = 0, petals = [], clouds = [], burst = [], last = 0, frame = 0, still = false;

const petal = (y) => {
  const near = Math.random() ** 2; // a few big ones close to the eye, most further away
  return { k: Math.floor(Math.random() * 12), x: rnd(-40, W), y: y ?? -80, s: 20 + near * 48, v: 20 + near * 38, sway: rnd(14, 44), ph: rnd(0, 6.3),
    r: rnd(0, 6.3), vr: rnd(-0.7, 0.7), tip: rnd(0, 6.3), vt: rnd(0.7, 1.9), a: 0.5 + near * 0.5 };
};
const cloud = (i) => ({ k: i % 3, x: rnd(-0.2, 1), y: rnd(0.25, 1), s: rnd(0.9, 1.6), vx: rnd(0.008, 0.022) * (i % 2 ? 1 : -1), r: rnd(0, 6.3), vr: rnd(-0.05, 0.05), ph: rnd(0, 6.3) });

function size() {
  const d = Math.min(devicePixelRatio || 1, 1.5);
  W = innerWidth; H = innerHeight;
  for (const c of [back, front]) { c.width = W * d; c.height = H * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); }
  const n = W < 700 ? 15 : 28;
  while (petals.length < n) petals.push(petal(rnd(0, H)));
  petals.length = n;
  if (!clouds.length) clouds = [0, 1, 2, 3, 4].map(cloud);
  if (still) paint();
}
function drawPetal(c, p, art) {
  const i = art[p.k % art.length], flat = i instanceof HTMLCanvasElement;
  if (!ok(i)) return;
  c.save();
  c.globalAlpha = p.a;
  c.translate(p.x + Math.sin(p.ph) * p.sway, p.y);
  c.rotate(p.r);
  if (flat) c.globalAlpha *= 0.55 + 0.45 * Math.sin(p.tip * 2); // sparks twinkle
  else c.scale(1, (art === pinks ? 0.25 : 0.8) + (art === pinks ? 0.75 : 0.2) * Math.abs(Math.cos(p.tip))); // petals tumble
  c.drawImage(i, -p.s / 2, -p.s / 2, p.s, p.s);
  c.restore();
}
function paint() {
  const now = look();
  ctxB.clearRect(0, 0, W, H);
  if (now.smoke) for (const c of clouds) {
    const puff = tinted(c.k, now.smoke);
    if (!puff) continue;
    const s = Math.max(W, H * 0.7) * c.s;
    ctxB.save();
    ctxB.globalAlpha = 0.34 + 0.14 * Math.sin(c.ph);
    ctxB.translate(c.x * W, c.y * H); ctxB.rotate(c.r);
    ctxB.drawImage(puff, -s / 2, -s / 2, s, s);
    ctxB.restore();
  }
  for (const p of petals) drawPetal(ctxB, p, now.drift);
  ctxF.clearRect(0, 0, W, H);
  for (const p of burst) drawPetal(ctxF, p, now.burst);
}
function tick(t) {
  frame = requestAnimationFrame(tick);
  if (t - last < 30) return;
  if (document.body.dataset.calm && !burst.length) { if (front.width) ctxF.clearRect(0, 0, W, H); last = t; return; } // nothing moves behind a chat // about 30 frames a second is plenty and saves battery
  const dt = Math.min(0.06, (t - last) / 1000);
  last = t;
  const up = look().rise;
  petals.forEach((p, i) => {
    p.y += p.v * (up ? -0.8 : 1) * dt; p.x += 7 * dt; p.ph += 0.8 * dt; p.r += p.vr * dt; p.tip += p.vt * dt;
    if (p.y > H + 90 || p.y < -90 || p.x > W + 90) petals[i] = petal(up ? H + 60 : undefined);
  });
  for (const c of clouds) {
    c.x += c.vx * dt; c.r += c.vr * dt; c.ph += 0.35 * dt;
    if (c.x > 1.6) c.x = -0.6; else if (c.x < -0.6) c.x = 1.6;
  }
  for (const p of burst) { p.vy += 420 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * 4 * dt; p.tip += p.vt * 3 * dt; p.life -= dt; p.a = Math.min(1, p.life * 1.6); }
  burst = burst.filter((p) => p.life > 0 && p.y < H + 80);
  paint();
}
export const isStill = () => still;
export function setStill(v) {
  still = v || calm.matches;
  cancelAnimationFrame(frame);
  document.documentElement.classList.toggle('still', still);
  if (still) { burst = []; paint(); } else { last = performance.now(); frame = requestAnimationFrame(tick); }
}
// A handful of petals thrown up from a point (defaults to the middle of the screen).
export function shower(x = W / 2, y = H * 0.6, n = 26) {
  if (still || document.hidden) return;
  for (let i = 0; i < n; i++) burst.push({ ...petal(y), x, sway: 0, s: rnd(26, 60), vx: rnd(-260, 260), vy: rnd(-620, -240), life: rnd(1.2, 2.2), a: 1 });
  burst = burst.slice(-90);
}
export const repaint = () => { if (still) paint(); };

addEventListener('resize', size);
calm.addEventListener('change', () => setStill(false));
document.addEventListener('visibilitychange', () => { cancelAnimationFrame(frame); if (!document.hidden && !still) { last = performance.now(); frame = requestAnimationFrame(tick); } });
for (const i of [...Object.values(LOOK).flatMap((l) => [...l.drift, ...l.burst]), ...SMOKE]) i.addEventListener('load', repaint);
size();
setStill(false);
