// 电视（原片 S21–S23）：一张点阵屏，间距 17.6 px，形状是显像管（超椭圆 |x/607|⁴ + |y/484|⁴ ≤ 1，以画面正中为心）。
// 白点黑底，点的面积就是画面的亮度：全黑也留一个小点（r 1.75），全白 r 8.6；雪花把点点亮到 r 9，相邻的亮点连起来。
// 雪花是 8 帧随机图案的循环，按原片的顺序播。

import { rand } from './core.js';

export const TV = { sx: 17.6, x0: 9.6, y0: 12.0, i0: 20, i1: 88, j0: 3, j1: 57, cx: 960, cy: 540, a: 607.2, b: 484 };
const w = TV.i1 - TV.i0 + 1, h = TV.j1 - TV.j0 + 1;
const AREA = (TV.sx * TV.sx) / Math.PI;

// 屏上的点：[x, y, 在 w×h 格子里的序号]
export const cells = [];
for (let j = TV.j0; j <= TV.j1; j++) {
  for (let i = TV.i0; i <= TV.i1; i++) {
    const x = TV.x0 + i * TV.sx, y = TV.y0 + j * TV.sx;
    if (((x - TV.cx) / TV.a) ** 4 + ((y - TV.cy) / TV.b) ** 4 <= 1) cells.push([x, y, (j - TV.j0) * w + (i - TV.i0)]);
  }
}

// 第 n 帧雪花（1–8）：每个点 47% 的机会亮到 r 9，少数（1.3%）半亮，其余暗
const statics = new Map();
export function staticInk(n) {
  if (!statics.has(n)) {
    const r = rand(1000 + n), v = new Float32Array(w * h);
    for (let k = 0; k < v.length; k++) {
      const u = r();
      v[k] = u < 0.47 ? 0.83 : u < 0.483 ? 0.09 + r() * 0.34 : 0;
    }
    statics.set(n, v);
  }
  return statics.get(n);
}

// 读回的节目素材的一帧（data/S22-tv.png，每帧 w×h），变成每格的墨量
export function footageInk(canvas) {
  const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const v = new Float32Array(w * h);
  for (let k = 0; k < v.length; k++) v[k] = d[k * 4] / 255;
  return v;
}

// 一帧的点：每格的墨量，或者两帧溶解（a = 0 是 from，1 是 to），原片换台就是这样：混的是视频信号，
// 点的面积是信号的 2.2 次方（线性光）
const G = 2.2;
export function tvDots(from, to = null, a = 0) {
  const out = [];
  for (const [x, y, k] of cells) {
    const v = to ? ((1 - a) * from[k] ** (1 / G) + a * to[k] ** (1 / G)) ** G : from[k];
    if (v > 0.002) out.push([x, y, Math.sqrt(v * AREA)]);
  }
  return out;
}

// 电视屏后面的画面：art() 取样出来的墨量（亮 = 1）铺到电视的格子上
export function tvInk(sample) {
  const w = TV.i1 - TV.i0 + 1, h = TV.j1 - TV.j0 + 1, v = new Float32Array(w * h);
  for (const [x, y, k] of cells) v[k] = sample(x, y);
  return v;
}
// 原片换台的溶解：3 帧，0.14 → 0.48 → 0.85
export const CHANNEL = [0.14, 0.48, 0.85];
