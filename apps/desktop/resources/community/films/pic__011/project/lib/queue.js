import { drawPerson } from "./hall.js";
import { clamp01, S, easeOut } from "./util.js";

// how many places the line has moved forward by time t
export function laneOffset(t, events) {
  let o = 0;
  for (const e of events) o += easeOut(S(t, e.t0, e.t0 + (e.dur || 0.62)));
  return o;
}

export function stepGlow(t, events, dur = 0.7) {
  // 0..1 pulse right after each advance
  let v = 0;
  for (const e of events) {
    const u = S(t, e.t0, e.t0 + dur);
    v = Math.max(v, u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0);
  }
  return v;
}

export function drawLine(ctx, cam, o) {
  const off = laneOffset(o.t, o.events);
  const N = o.n;
  const arr = [];
  for (let k = 0; k < N; k++) {
    const kp = k - off;
    if (kp < -1.15 || kp > o.visibleMax + 0.8) continue;
    const p = o.people[k];
    const alpha = Math.min(
      clamp01((kp + 1.05) / 0.5),
      clamp01((o.visibleMax + 0.55 - kp) / 0.45)
    );
    arr.push({ kp, alpha, p });
  }
  arr.sort((a, b) => b.kp - a.kp);
  for (const it of arr) {
    const p = it.p;
    const z = o.zFront - o.spacing * it.kp;
    // the one at the counter leans in a touch
    const lean = it.kp < 0.4 ? -0.03 : 0;
    drawPerson(ctx, cam, {
      x: p.x + lean, z, h: p.h, seed: p.seed, t: o.t,
      rim: o.rim ?? 0.8, sw: p.sw, alpha: it.alpha * (o.alpha ?? 1),
      color: o.color,
    });
  }
  return off;
}
