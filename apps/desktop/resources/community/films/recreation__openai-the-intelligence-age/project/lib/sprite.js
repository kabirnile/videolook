// 像素画：一个点一个像素，画在固定的点阵屏上（猎人、火焰、马、飞机、电脑窗口）。
// 两种来源：一张 1-bit 的逐帧精灵表（手做的像素动画），或者每帧现画的矢量图形（印到格子上就是像素画）。
// 另有"点阵精灵"：一整片点阵绕中心转（轮子），只有角度是关键帧，点永远贴着转过的格子。
import { clamp } from './core.js';

// 1-bit 精灵表：base.png 每帧一块 cw × ch 的格子，base.json 写 cols、cells: [cw, ch]、每帧的 { sx, sy, x0, y0, r }
export async function sheet(base) {
  const meta = await (await fetch(`${base}.json`)).json();
  const im = new Image(); im.src = `${base}.png`; await im.decode();
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  const [cw, ch] = meta.cells;
  return {
    meta,
    // 第 i 帧亮着的格子，按它那帧的网格放：[x, y, r]
    dots(i, grid = null) {
      i = clamp(Math.round(i), 0, meta.frames.length - 1);
      const f = grid || meta.frames[i];
      const ox = (i % meta.cols) * cw, oy = Math.floor(i / meta.cols) * ch, out = [];
      for (let j = 0; j < ch; j++) for (let k = 0; k < cw; k++) {
        if (px[((oy + j) * c.width + ox + k) * 4] > 127) out.push([f.x0 + k * f.sx, f.y0 + j * f.sy, f.r]);
      }
      return out;
    },
  };
}

// 点阵精灵绕 (cx, cy) 转 angle（弧度）：pattern 是格子坐标 [[i, j], …]，间距 S，点半径 r（轮子：S 30、r 13）
export function spin(pattern, angle, { cx = 960, cy = 540, S = 30, r = 13 } = {}) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return pattern.map(([i, j]) => [cx + (i * c - j * s) * S, cy + (i * s + j * c) * S, r]);
}

// 圆盘、圆环这类图案：半径 R 格以内（hole 格以内挖空）的格子
export function discPattern(R, hole = 0, square = false) {
  const out = [];
  for (let j = -Math.ceil(R); j <= Math.ceil(R); j++) for (let i = -Math.ceil(R); i <= Math.ceil(R); i++) {
    const d = Math.hypot(i, j);
    const inHole = square ? Math.max(Math.abs(i), Math.abs(j)) <= hole : d <= hole;
    if (d <= R + 0.01 && !inHole) out.push([i, j]);
  }
  return out;
}

// 淡入淡出的像素：露出多少（0–1）的点画成半透明的整颗点（S06 石头）
export function reveal(ctx, list, color) {
  ctx.fillStyle = color;
  for (const [x, y, r, a = 1] of list) {
    if (a <= 0) continue;
    ctx.globalAlpha = Math.min(1, a);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
