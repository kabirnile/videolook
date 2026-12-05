export const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
export const lerp = (a, b, u) => a + (b - a) * u;
export const S = (t, a, b) => clamp01((t - a) / (b - a));

// ---- easing: three curves, and only three (see base.css) ----
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-5) return sy(t);
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0, hi = 1, m = t;
    for (let i = 0; i < 26; i++) {
      m = (lo + hi) / 2;
      const v = sx(m);
      if (Math.abs(v - x) < 1e-5) break;
      if (v < x) lo = m; else hi = m;
    }
    return sy(m);
  };
}

// entrances land: cubic-bezier(.22, 1, .36, 1)
export const easeOut = bezier(0.22, 1, 0.36, 1);
// reposition and camera: cubic-bezier(.65, 0, .35, 1)
export const io = bezier(0.65, 0, 0.35, 1);
// exits leave: cubic-bezier(.7, 0, .84, 0)
export const easeIn = bezier(0.7, 0, 0.84, 0);

export const easeOut5 = (u) => 1 - Math.pow(1 - u, 5);
export const smoother = (u) => u * u * u * (u * (u * 6 - 15) + 10);
export const expoOut = (u) => u >= 1 ? 1 : 1 - Math.pow(2, -10 * u);
// soft landing with a whisper of overshoot, for objects settling
export const settle = (u) => {
  if (u >= 1) return 1;
  const c = 1.35;
  return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
};

// ---- the motion language, as numbers: Premium, 0.4s base unit ----
export const MOTION = {
  unit: 0.4,      // big moves are 2× this, micro 0.5×
  out: 0.5,       // a text or object entrance
  micro: 0.3,     // a mark, a tick, a dot
  exit: 0.26,     // everything leaving
  stagger: 0.06,  // 60ms cascade between a group's members
  travel: 18,     // px an entrance rises; nothing travels further
  cam: 1.6,       // a camera move
  hold: 0.3,      // stillness after a beat, minimum
};

// an entrance: eased, staggered by index
export const rise = (t, at, i = 0, dur = MOTION.out) =>
  easeOut(S(t, at + i * MOTION.stagger, at + i * MOTION.stagger + dur));

// the CSS it turns into
export const yIn = (u, d = MOTION.travel) => `translateY(${(1 - u) * d}px)`;

// a way out, timed from the beat's end
export const fadeOut = (t, at, dur = MOTION.exit) => 1 - easeIn(S(t, at, at + dur));

// ambient: a slow, low-amplitude breath that never asks to be watched
export const breath = (t, period = 12, phase = 0) => 0.5 + 0.5 * Math.sin((t / period + phase) * Math.PI * 2);

// the plate breathes, the type holds: a 2% push that never resolves
export const plate = (t, a, b, from = 1, to = 1.02) => lerp(from, to, io(S(t, a, b)));

export const seg = (t, a, b, fn = easeOut) => fn(S(t, a, b));

// deterministic pseudo random
export function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

export function set(e, o) {
  if (o.x != null || o.y != null || o.s != null || o.r != null) {
    const x = o.x || 0, y = o.y || 0, s = o.s == null ? 1 : o.s, r = o.r || 0;
    e.style.transform = `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`;
  }
  if (o.o != null) e.style.opacity = o.o;
}

export function pct(x, d = 1) { return (x * 100).toFixed(d) + "%"; }

export function fmt(n, d = 0) {
  return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}

// counter that is a pure function of t
export function count(t, a, b, from, to, fn = easeOut) {
  const u = S(t, a, b);
  return from + (to - from) * fn(u);
}

export async function fontsReady() {
  await document.fonts.ready;
  // force the weights we use to load
  const specs = ["400 20px 'Noto Sans SC'", "500 20px 'Noto Sans SC'", "700 20px 'Noto Sans SC'",
                 "600 20px 'Noto Serif SC'", "400 20px 'Noto Serif SC'",
                 "400 20px 'Geist'", "500 20px 'Geist'"];
  await Promise.all(specs.map(s => document.fonts.load(s, "排队ABC0123")));
  await document.fonts.ready;
}
