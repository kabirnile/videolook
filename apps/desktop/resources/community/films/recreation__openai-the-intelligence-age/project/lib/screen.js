// 点阵屏：参考片里所有"画面"的印法。屏是一张固定的点阵，画面在屏后面动；每个点只看自己身后那一点画面，
// 两种画法：
//   网点 halftone  点的面积就是那里的墨量（画面越暗点越大，大到和邻居重叠时按重叠后的实际覆盖反算半径）
//   像素 pixel     点一样大，只亮或灭（猎人、马、飞机、电脑窗口）
// 镜头的推拉多半是在动这张屏的参数：拉远时间距变小、点不缩、越来越重叠直到实心；钻进点里时间距绕正中变大。
// 来自技法复刻：rebuild/lib/dots.js（screen、inkOf）、b-footage.js（areaRadius、trueSize）、a-screen.js（网点曲线）。
import { W, H, clamp } from './core.js';
import { PUSH_IN } from './presets.js';

// 一张固定点阵：点在 (x0 + i·sx, y0 + j·sy)；它不动，画面在它后面动
export function screen({ sx, sy = sx, x0 = sx / 2, y0 = sy / 2, x = 0, y = 0, w = W, h = H }) {
  const i0 = Math.ceil((x - x0) / sx - 0.5), i1 = Math.floor((x + w - x0) / sx + 0.5);
  const j0 = Math.ceil((y - y0) / sy - 0.5), j1 = Math.floor((y + h - y0) / sy + 0.5);
  const cells = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cells.push([x0 + i * sx, y0 + j * sy, i, j]);
  return { sx, sy, x0, y0, cells };
}
// 原片多数屏以画面正中为锚：一个点永远在 (960, 540)，网格放大缩小都绕它（火车、X 光、飞机，量到 0.01 px）
export const centred = (sx, sy = sx, [ax, ay] = [960, 540]) => screen({ sx, sy, x0: ax - Math.floor(ax / sx) * sx, y0: ay - Math.floor(ay / sy) * sy });
// 也有以画面左边为锚的（玉米变田、月亮落海）：x 相位一直是 0
export const leftAnchored = (sx, sy = sx, y0 = sy / 2) => screen({ sx, sy, x0: 0, y0 });

// 以 (cx, cy) 为锚的屏换了间距：点的位置和网点半径都和间距成正比，所以一帧画好的点按间距之比绕锚缩放，就是新屏上
// 同一格的点（推近、钻进点里：素材按它自己的屏存，画到镜头要的屏上）
export const rescreen = (list, from, to, [cx, cy] = [W / 2, H / 2]) =>
  list.map(([x, y, r]) => [cx + (x - cx) * (to / from), cy + (y - cy) * (to / from), r * (to / from)]);

// 推近一层网点（原片 S14–S15）：开始推近后第 f 帧的间距
export const pushSpacing = (f, { from, slow, fast, at } = PUSH_IN) => from + slow * Math.min(f, at) + fast * Math.max(0, f - at);

// ---------------------------------------------------------------- 墨量到点

// 网点：sx × sy 的格子里墨量为 v 的点的半径。半格以内就是面积律 v·sx·sy = πr²；超过半格点和邻居重叠，重叠只算一次，
// 所以要再大一点才能印出同样的墨量（画面里亮的地方点连成一片）。
const lens = (r, d) => (d >= 2 * r ? 0 : 2 * r * r * Math.acos(d / (2 * r)) - (d / 2) * Math.sqrt(4 * r * r - d * d));
export function areaRadius(v, sx, sy = sx) {
  if (v <= 0) return 0;
  const cell = sx * sy;
  const r0 = Math.sqrt((v * cell) / Math.PI);
  if (r0 <= Math.min(sx, sy) / 2) return r0;
  let lo = r0, hi = Math.hypot(sx, sy) / 2;
  const inked = (r) => (Math.PI * r * r - lens(r, sx) - lens(r, sy)) / cell;
  if (inked(hi) <= v) return hi;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (inked(m) < v) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

// 浏览器画小圆是内接多边形，墨不足（量的：2.25 px 以下只有 0.905，10 px 以下 0.975）：按设备上的半径补回来
function inkRatio(rho) {
  if (rho < 0.5) return 0.64;
  if (rho < 0.75) return 0.64 + (rho - 0.5) * (0.904 - 0.64) / 0.25;
  if (rho < 2.25) return 0.905;
  if (rho < 10) return 0.975;
  if (rho < 20) return 0.992;
  return 0.999;
}
export function trueSize(ctx, list) {
  const k = ctx.getTransform().a || 1;
  return list.map(([x, y, r]) => [x, y, r / Math.sqrt(inkRatio(r * k))]);
}

// 网点：每个点按身后的墨量（0–1）印，max 是点的半径上限（占间距的比例，原片多在 0.36–0.49）
export function halftone(scr, ink, { gain = 1, floor = 0, max = Infinity } = {}) {
  const out = [];
  for (const [cx, cy] of scr.cells) {
    const v = clamp(ink(cx, cy) * gain);
    let r = v > 0 ? areaRadius(v, scr.sx, scr.sy) : 0;
    if (floor > 0) r = Math.max(r, floor);                 // 电视：全黑也留一个小点
    r = Math.min(r, max);
    if (r > 0) out.push([cx, cy, r]);
  }
  return out;
}

// 像素：墨量过 cut 的点亮，半径 r（猎人 8.25/20.4、马 13/30、飞机 13.8/33.48）；soft 让亮灭有一档半亮
export function pixels(scr, ink, { r = scr.sx * 0.41, cut = 0.5 } = {}) {
  const out = [];
  for (const [cx, cy] of scr.cells) if (ink(cx, cy) >= cut) out.push([cx, cy, r]);
  return out;
}

// 两档网点（S09 玉米：深 r 14、浅 r 10.9）：和原片同一个做法，先按网点曲线算半径，再吸到最近的一档（footage.js twoLevels）
const toDot = halftoneCurve();
export function twoTone(scr, ink, { levels = [10.9, 14], below = 7 } = {}) {
  const out = [];
  for (const [cx, cy] of scr.cells) {
    const r = toDot(clamp(ink(cx, cy))) * scr.sx;
    if (r > 0) out.push([cx, cy, r > below ? levels.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)) : r]);
  }
  return out;
}

// ---------------------------------------------------------------- 屏后面的画面

// 一块画布上的画面，读一次，任意位置双线性取墨量。dark: 墨是黑（白纸上）；否则墨是亮（黑底上的光）
export function inkOf(canvas, { dark = true } = {}) {
  const { width: w, height: h } = canvas;
  const sx = W / w, sy = H / h;
  const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const v = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) v[i] = dark ? 1 - d[i * 4] / 255 : d[i * 4] / 255;
  return (x, y) => {
    const fx = x / sx - 0.5, fy = y / sy - 0.5;
    const i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j;
    const at = (ii, jj) => (ii < 0 || jj < 0 || ii >= w || jj >= h ? 0 : v[jj * w + ii]);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}

// 每帧画在屏后面的画面：draw(g) 用 Canvas 2D 在 1920×1080 的坐标里画（白纸上画黑），返回墨量取样。
// 画面是"渲染出来再过网"，所以半分辨率就够（点都比 2 px 大）。
export function art(res = 0.5) {
  const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(Math.round(W * res), Math.round(H * res)) : Object.assign(document.createElement('canvas'), { width: Math.round(W * res), height: Math.round(H * res) });
  const g = c.getContext('2d', { willReadFrequently: true });
  return (draw, { dark = true } = {}) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = dark ? '#fff' : '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.setTransform(res, 0, 0, res, 0, 0);
    draw(g);
    return inkOf(c, { dark });
  };
}

// 网点曲线（读回素材的明暗 → 点占间距的比例）：原片 A 组镜头用它把素材变回点
export function halftoneCurve(sigma = 0.35, max = 0.75) {
  const N = 48, sp = 1.5, pts = [];
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
    const x = ((a + 0.5) / N * 2 - 1) * sp, y = ((b + 0.5) / N * 2 - 1) * sp;
    pts.push([x, y, Math.exp(-(x * x + y * y) / (2 * sigma * sigma))]);
  }
  const total = pts.reduce((s, p) => s + p[2], 0), hh = (2 * sp) / N;
  const tone = (rs) => {
    let v = 0;
    for (const [x, y, w] of pts) {
      const fx = x - Math.round(x), fy = y - Math.round(y);
      v += w * Math.min(1, Math.max(0, 0.5 + (rs - Math.sqrt(fx * fx + fy * fy)) / hh));
    }
    return v / total;
  };
  const rs = [], tones = [];
  for (let r = 0; r <= max + 1e-9; r += 0.005) { rs.push(r); tones.push(tone(r)); }
  for (let i = 1; i < tones.length; i++) tones[i] = Math.max(tones[i], tones[i - 1]);
  return (v) => {
    if (v <= tones[0]) return 0;
    if (v >= tones[tones.length - 1]) return max;
    let lo = 0, hi = tones.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tones[m] < v) lo = m; else hi = m; }
    const u = (v - tones[lo]) / (tones[hi] - tones[lo] || 1);
    return rs[lo] + u * (rs[hi] - rs[lo]);
  };
}
