// 融球：会像液体一样融合、分开的大点（参考片的细胞分裂、水滴、旋涡、吞没）。
// 场 Σ(r/d)^power，等值线 1：单独一个球就是它自己的圆，靠近长出颈，拉开颈会断（量的：幂 2 最贴原片）。
import { W, H, PAPER, INK, clamp, lerp, ellipses, dots, ease } from './core.js';
const landingEase = ease.landing;

// ---------------------------------------------------------------- 融球

// 每个球 {x, y, r, sx, sy, rot}：单独一个就是它自己的圆（顺自己的轴拉 sx、横向 sy、转 rot）。靠近时场 Σ(r/d)^power 长出颈
// 把它们连起来，拉开颈就断：细胞分裂、水滴相融都是这样。幂越高，球在相连之前保持圆的时间越长。
const gooCanvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H) : null;
export function goo(ctx, balls, color, { power = 2, margin = 1.6 } = {}) {
  if (!balls.length) return;
  const c = gooCanvas || Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const b of balls) {
    const R = b.r * Math.max(b.sx ?? 1, b.sy ?? 1) * margin;
    x0 = Math.min(x0, b.x - R); y0 = Math.min(y0, b.y - R);
    x1 = Math.max(x1, b.x + R); y1 = Math.max(y1, b.y + R);
  }
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
  x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
  const w = x1 - x0, h = y1 - y0;
  if (w <= 0 || h <= 0) return;
  const img = g.createImageData(w, h), px = img.data;
  const [cr, cg, cb] = color === PAPER ? [255, 255, 255] : [0, 0, 0];
  const B = balls.map((b) => {
    const rot = b.rot ?? 0;
    return { x: b.x, y: b.y, rp: Math.pow(b.r, power), c: Math.cos(rot), s: Math.sin(rot), isx: 1 / (b.sx ?? 1), isy: 1 / (b.sy ?? 1) };
  });
  const p = power;
  for (let j = 0; j < h; j++) {
    const y = y0 + j + 0.5;
    for (let i = 0; i < w; i++) {
      const x = x0 + i + 0.5;
      let f = 0, fx = 0, fy = 0;
      for (const b of B) {
        const dx = x - b.x, dy = y - b.y;
        const u = (dx * b.c + dy * b.s) * b.isx, v = (-dx * b.s + dy * b.c) * b.isy;
        const d2 = u * u + v * v + 1e-6;
        const fi = b.rp * Math.pow(d2, -p / 2);
        f += fi;
        const k = -p * fi / d2;                                  // ∂fi/∂u = k·u, ∂fi/∂v = k·v
        fx += k * (u * b.c * b.isx - v * b.s * b.isy);
        fy += k * (u * b.s * b.isx + v * b.c * b.isy);
      }
      // the field's distance to its edge, in pixels: inside > 0
      const sd = (f - 1) / (Math.hypot(fx, fy) + 1e-9);
      const a = sd >= 0.5 ? 1 : sd <= -0.5 ? 0 : sd + 0.5;
      if (a > 0) {
        const o = (j * w + i) * 4;
        px[o] = cr; px[o + 1] = cg; px[o + 2] = cb; px[o + 3] = a * 255;
      }
    }
  }
  g.clearRect(0, 0, W, H);
  g.putImageData(img, x0, y0);
  ctx.drawImage(c, 0, 0);
}


// ---------------------------------------------------------------- 分裂（模板：原片 S02 逐帧拟合的 51 帧）

// 原片的分裂是出芽：右边冒出小球，边走边长，颈越拉越细，第 100 帧断开，断口 2 帧内收圆；分开后过冲 3 帧再回来；
// 5.0 s 两个同时竖着拉长掐成四个（右边先断，左边晚一帧），5.5 s 四个一帧之内变八个、被速度拉成椭圆。
// 这里把那 51 帧关键帧当模板：换中心、大小、角度、快慢，用到任何一个点上。
export async function divideTemplate(src = 'data/S02-goo.json') {
  const keyed = await (await fetch(src)).json();
  const first = 96, n = Object.keys(keyed).length;
  return {
    frames: n,
    // 第 f 帧（0 起，可以是小数取最近帧），以 (cx, cy) 为原片的 (960, 540)，scale 缩放，rot 转角
    draw(ctx, f, { cx = 960, cy = 540, scale = 1, rot = 0, color = INK } = {}) {
      const key = keyed[first + clamp(Math.round(f), 0, n - 1)];
      const c = Math.cos(rot), s = Math.sin(rot);
      const balls = key.b.map(([x, y, r, sx, sy, a]) => {
        const dx = (x - 960) * scale, dy = (y - 540) * scale;
        return { x: cx + dx * c - dy * s, y: cy + dx * s + dy * c, r: r * scale, sx, sy, rot: a + rot };
      });
      if (key.m === 'g') goo(ctx, balls, color);
      else ellipses(ctx, balls.map((b) => [b.x, b.y, b.r, b.sx, b.sy, b.rot]), color);
    },
  };
}

// ---------------------------------------------------------------- 水滴（原片 S14，逐帧量的形状）

// 原片五颗水滴是同一套动作：从画面边上冒头 2 帧 → 被速度拉长的胶囊 2 帧 → 落地那帧是水滴形、尖头指着来路 → 收成圆点，
// 8 帧里胀到约 1.25 倍再回来，同时往来路退回（11 帧，慢进慢出）。不管从多远落下，都是这几帧走完：落差大就落得快、拉得长
// （量的：落差 607 px 的胶囊长 278–328，410 px 的 184–240，正比于落差），往回弹的距离各不相同（43–70 px）。
// 这里把第 4 颗（709–724 帧，从画面上沿落到 (1820.6, 607.4)，落差 607.4，往回弹 70 px）当模板：换落点、方向、落差、回弹。
// shapes/draw 的 f 从冒头那帧算起，第 LANDS 帧落地。
export const LANDS = 5;
export async function dropTemplate(src = 'data/S14-swirl.json', { first = 709, last = 724, at = [1820.6, 607.4], drop = 607.4, back = 70 } = {}) {
  const shapes = (await (await fetch(src)).json()).shapes;
  const mine = (s) => Math.abs((s[0] === 'balls' ? s[1][0][0] : s[1]) - at[0]) < 60;
  const frames = [];
  for (let n = first; n <= last; n++) frames.push(shapes[n].filter(mine));
  return {
    frames: frames.length,
    // at 落点；dir 落下的方向（弧度，π/2 往下落，-π/2 往上升）；fall 从多远落下（px，沿 dir）；recoil 往回弹多少 px
    shapes(f, { at: [ax, ay] = at, dir = Math.PI / 2, fall = drop, recoil = back } = {}) {
      const k = clamp(Math.round(f), 0, frames.length - 1), rot = dir - Math.PI / 2, c = Math.cos(rot), s = Math.sin(rot);
      // 模板里落下的方向是 +y：落地前沿 y 按落差缩放，落地后按回弹缩放，横向不变
      const along = k < LANDS ? fall / drop : recoil / back;
      const put = (x, y) => {
        const dx = x - at[0], dy = (y - at[1]) * along;
        return [ax + dx * c - dy * s, ay + dx * s + dy * c];
      };
      return frames[k].map((sh) => {
        if (sh[0] === 'ball') {
          const [, x, y, a, b, ang] = sh;
          return ['ball', ...put(x, y), a, b, ang + rot];
        }
        return ['balls', sh[1].map(([x, y, r]) => [...put(x, y), r])];
      });
    },
    draw(ctx, f, opts = {}, color = INK) { drawShapes(ctx, this.shapes(f, opts), 0, color); },
  };
}

// ---------------------------------------------------------------- 月亮落（原片 S11，量的）

// 先慢慢下沉（sink，px/帧），再按最后的速度蓄力 2 帧；这 6 帧里横半径从起点缩到 r[0]，第 4–6 帧纵向拉长到 stretch；
// 然后按 fall 加速掉下，横半径按掉下的距离从 r[0] 缩到 r[1]，拉长按掉下比例的平方收回，落地时正圆。
// 第 f 帧返回椭圆点 [x, y, r, 1, 纵向拉长]，交给 ellipses() 画。
export function moonfall(f, { start: [x0, y0, rs], sink, stretch, fall, r: [r0, r1] }) {
  const pre = sink.length + 2, drop = fall.reduce((a, b) => a + b, 0);
  let y = y0, u = 0;
  for (let i = 1; i <= f; i++) {
    if (i <= pre) y += sink[Math.min(i, sink.length) - 1];
    else if (i - pre - 1 < fall.length) { y += fall[i - pre - 1]; u += fall[i - pre - 1] / drop; }
  }
  const rx = f <= pre ? lerp(rs, r0, f / pre) : lerp(r0, r1, u);
  const st = f <= pre ? 1 + (stretch - 1) * clamp((f - sink.length + 1) / 3) : 1 + (stretch - 1) * (1 - u * u);
  return [x0, y, rx, 1, st];
}

// ---------------------------------------------------------------- 按帧取形（S14 旋涡这类太自由的形状）

// 每帧一串形状，按世界坐标放，镜头平移 dx（make/b-drops.py 从原片逐帧取的）：
//   ['ball', x, y, a, b, angle]       一颗点，圆或略扁（半轴 a、b）
//   ['capsule', x0, y0, x1, y1, w]    被速度拉长的胶囊
//   ['balls', [[x, y, r], …]]         一串圆：落地的水滴形，或旋涡的一条弧
export function drawShapes(ctx, shapes, dx, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const s of shapes) {
    if (s[0] === 'ball') {
      const [, x, y, a, b, ang] = s;
      ctx.moveTo(x + dx + a * Math.cos(ang), y + a * Math.sin(ang));
      ctx.ellipse(x + dx, y, a, b, ang, 0, Math.PI * 2);
    } else if (s[0] === 'capsule') {
      const [, x0, y0, x1, y1, w] = s;
      const ang = Math.atan2(y1 - y0, x1 - x0), r = w / 2;
      ctx.moveTo(x0 + dx + r * Math.cos(ang + Math.PI / 2), y0 + r * Math.sin(ang + Math.PI / 2));
      ctx.arc(x0 + dx, y0, r, ang + Math.PI / 2, ang - Math.PI / 2);
      ctx.arc(x1 + dx, y1, r, ang - Math.PI / 2, ang + Math.PI / 2);
      ctx.closePath();
    } else {
      for (const [x, y, r] of s[1]) {
        ctx.moveTo(x + dx + r, y);
        ctx.arc(x + dx, y, r, 0, Math.PI * 2);
      }
    }
  }
  ctx.fill('nonzero');
}

// 镜头平移（S13–S14）：dx px，用 frames 帧，ease.landing（开头那条招牌曲线，末尾带一点过冲）。f 从开始平移算起。
export const panAt = (f, { dx = -853.1, frames = 61.32 } = {}) => dx * landingEase(clamp(f / frames));
