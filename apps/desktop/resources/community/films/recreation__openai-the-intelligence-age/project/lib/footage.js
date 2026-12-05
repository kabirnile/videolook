// 画面素材：原片里先有画面、再过点阵屏的部分（猎人、火、马、玉米、田、海、浪、火车、蒸汽、灯泡、X 光、飞机、电视节目、
// 宇航员、电脑窗口）。画面可以是拍的、手绘的逐帧动画、三维渲染的，也可以是我们自己画的。
// 存法：按点阵屏自己的分辨率存，一个点一个值，一帧一小块，拼成一张灰度图（整部片的素材加起来几 MB，能一起打开）。
// 读法三种（复刻时三组各写了一种，这里统一）：
//   cells   每格一个明暗，配网点曲线变回点占间距的比例；每帧带自己的屏（间距、相位）。火、轮、马、玉米、田、海
//   inked   每格一个墨量，按面积律变回半径（重叠时按实际覆盖反算）。浪、吞没、落点、火车、蒸汽、灯泡、X 光、穿过点
//   strip   整帧的低分辨率灰度条，页面自己放到屏后面取样。电视节目、宇航员、电脑窗口
// 来自技法复刻：rebuild/lib/a-screen.js（cellFootage）、b-footage.js（loadFootage）、dots.js（footage）。
import { clamp } from './core.js';
import { areaRadius, halftoneCurve } from './screen.js';

async function pixelsOf(src) {
  const im = new Image();
  im.src = src;
  await im.decode();
  const c = document.createElement('canvas');
  c.width = im.width; c.height = im.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0);
  const rgba = g.getImageData(0, 0, im.width, im.height).data;
  const v = new Uint8Array(im.width * im.height);
  for (let i = 0; i < v.length; i++) v[i] = rgba[i * 4];
  return { v, w: im.width, h: im.height };
}

// ---------------------------------------------------------------- cells：明暗 + 网点曲线

// src.png 和同名 .json（或给 layout）：每帧 [s, x0, y0, i0, j0, n, m, sy] 和一块 n×m 的明暗（0–255）。
// frame(k).dots() 给出这帧屏上每个点和它的明暗（0–1）；toDot(v)·s 是点的半径（toDot = halftoneCurve()）。
export async function cells(src, layout = null) {
  const meta = layout || await (await fetch(src.replace(/\.png$/, '.json'))).json();
  const { v, w } = await pixelsOf(src);
  return {
    meta,
    frame(k) {
      const f = meta.frames[meta.first + k];
      if (!f) return null;
      const [s, x0, y0, i0, j0, n, m, sy = s] = f;
      const tx = (k % meta.cols) * meta.tw, ty = Math.floor(k / meta.cols) * meta.th;
      return {
        s, sy, x0, y0,
        *dots() {
          for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
            const t = v[(ty + j) * w + tx + i] / 255;
            if (t > 0) yield [x0 + (i0 + i) * s, y0 + (j0 + j) * sy, t];
          }
        },
      };
    },
  };
}
export { halftoneCurve };

// 两档网点（S09 玉米：深 r 14、浅 r 10.9）：网点曲线算出的半径吸到最近的一档，小于 below 的保持原样（玉米的淡边）
export const twoLevels = (r, { levels = [10.9, 14], below = 7 } = {}) =>
  r > below ? levels.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)) : r;

// ---------------------------------------------------------------- inked：墨量 + 面积律

// data/name.png 和 data/name.json：每帧 [sx, sy, x0, y0, white, ax, ay, w, h, i0, j0]（屏、白点还是黑点、这帧在图里的块）。
export async function inked(name) {
  const meta = await (await fetch(`data/${name}.json`)).json();
  const { v, w: W } = await pixelsOf(`data/${name}.png`);
  return {
    meta,
    count: meta.count,
    screenOf(k) {
      const [sx, sy, x0, y0, white] = meta.frames[clamp(k, 0, meta.count - 1)];
      return { sx, sy, x0, y0, white };
    },
    // 第 k 帧的点：每格的点盖住格子里素材那么多的墨
    dots(k) {
      const [sx, sy, x0, y0, , ax, ay, w, h, i0, j0] = meta.frames[clamp(k, 0, meta.count - 1)];
      const out = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const t = v[(ay + j) * W + ax + i];
        if (t) out.push([x0 + (i0 + i) * sx, y0 + (j0 + j) * sy, areaRadius(t / 255, sx, sy)]);
      }
      return out;
    },
  };
}

// ---------------------------------------------------------------- strip：整帧灰度条

// 一张灰度条（每帧 w×h，一行 cols 帧）。frame(k) 是第 k 帧的画布：整幅画面交给 screen.js 的 inkOf 取样；
// 按屏的分辨率存的（每个点一个值）交给 stripInk 按格取。
export async function strip(src, { count, w, h, cols }) {
  const im = new Image();
  im.src = src;
  await im.decode();
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  return {
    count, w, h,
    frame(k) {
      k = clamp(Math.round(k), 0, count - 1);
      g.clearRect(0, 0, w, h);
      g.drawImage(im, (k % cols) * w, Math.floor(k / cols) * h, w, h, 0, 0, w, h);
      return c;
    },
  };
}

// 灰度条的一帧按格取：屏 {sx, sy, x0, y0} 上第 (i0 + i, j0 + j) 个点取这帧 (i, j) 像素的值（0–1），不插值
export function stripInk(canvas, { sx, sy = sx, x0, y0, w, h, i0 = 0, j0 = 0 }) {
  const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  return (x, y) => {
    const i = Math.round((x - x0) / sx) - i0, j = Math.round((y - y0) / sy) - j0;
    return i < 0 || j < 0 || i >= w || j >= h ? 0 : d[(j * w + i) * 4] / 255;
  };
}
