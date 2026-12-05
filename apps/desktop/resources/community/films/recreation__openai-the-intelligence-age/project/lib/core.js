// 管线的底：舞台、时间、随机、画点。和参考片一样：1920×1080，24 帧，黑点白纸或白点黑底，点带一点软边。
// 全部来自技法复刻（research/openai-intelligence-age/rebuild/lib/dots.js），量过的数都在 presets.js。

export const W = 1920, H = 1080, FPS = 24;
export const INK = '#000', PAPER = '#fff';

// ---------------------------------------------------------------- 舞台

// begin(bg) 清成底色，之后 ctx 按 1920×1080 的画面坐标画。scale 是画面像素到设备像素的倍数。
export function stage(canvas = document.querySelector('canvas')) {
  const ctx = canvas.getContext('2d');
  const st = {
    canvas, ctx, scale: 1,
    begin(bg) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const s = Math.min(w / W, h / H);
      st.scale = s;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.filter = 'none';
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.setTransform(s, 0, 0, s, (w - W * s) / 2, (h - H * s) / 2);
      return ctx;
    },
    // 参考片的小点都有一点软边（量的：高斯 0.6–0.8 px，像大尺寸渲染再缩小）
    soft(px = 0.7) { ctx.filter = px > 0 ? `blur(${px * st.scale}px)` : 'none'; },
  };
  return st;
}

// ---------------------------------------------------------------- 时间

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const frameOf = (t) => Math.floor(t * FPS + 0.01);

// 动画软件图表编辑器里的 cubic-bezier：x 是时间，y 是值
export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (s) => ((ax * s + bx) * s + cx) * s, Y = (s) => ((ay * s + by) * s + cy) * s;
  const dX = (s) => (3 * ax * s + 2 * bx) * s + cx;
  return (u) => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let s = u;
    for (let i = 0; i < 8; i++) {
      const e = X(s) - u, d = dX(s);
      if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break;
      s -= e / d;
    }
    if (s < 0 || s > 1 || Math.abs(X(s) - u) > 1e-4) {
      let a = 0, b = 1;
      for (let i = 0; i < 40; i++) { s = (a + b) / 2; if (X(s) < u) a = s; else b = s; }
    }
    return Y(s);
  };
}

// 参考片自己的曲线（量的）
export const ease = {
  linear: (u) => u,
  in: bezier(0.42, 0, 1, 1),
  out: bezier(0, 0, 0.58, 1),
  inOut: bezier(0.42, 0, 0.58, 1),
  easy: bezier(0.33, 0, 0.67, 1),
  breathe: bezier(0.51, 0, 0.34, 1),      // 开头的点胀出去：全片的招牌曲线
  contract: bezier(0.74, 0, 0.32, 1),     // 缩回来：先慢后快
  landing: bezier(0.501, 0, 0.333, 1.095), // 同一条招牌曲线，末尾带一点过冲（镜头平移、落定）
  outBack: (u) => { const c = 1.70158; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; },
};

// 关键帧：[[t, v], [t, v, 进入这一帧的缓动], …]；v 可以是数组
export function keys(list, t, fallback = ease.easy) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [t1, v1, e] = list[i];
    if (t <= t1) {
      const [t0, v0] = list[i - 1];
      const u = (e || fallback)((t - t0) / (t1 - t0));
      return Array.isArray(v0) ? v0.map((a, j) => lerp(a, v1[j], u)) : lerp(v0, v1, u);
    }
  }
  return list[list.length - 1][1];
}

// 按帧取一串逐帧数值（超出两端取端值），f 可以是小数
export function perFrame(list, f) {
  if (f <= 0) return list[0];
  if (f >= list.length - 1) return list[list.length - 1];
  const i = Math.floor(f), u = f - i;
  return lerp(list[i], list[i + 1], u);
}
// 原片量的一串逐帧值，搬到新的起点和终点上：节奏（每帧走多少比例）和原片一模一样。remap(SHRINK, f, 40, 12)
export function remap(list, f, a = list[0], b = list[list.length - 1]) {
  const v0 = list[0], v1 = list[list.length - 1];
  return v1 === v0 ? a : a + (b - a) * (perFrame(list, f) - v0) / (v1 - v0);
}

// 确定的随机：同一个种子永远同样的数，同一个 t 永远同一帧
export function rand(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- 画点

// 一次画很多点，每个 [x, y, r]；r ≤ 0 跳过
export function dots(ctx, list, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const d of list) {
    const x = d[0], y = d[1], r = d[2];
    if (!(r > 0.05)) continue;
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

// 椭圆点 [x, y, r, sx, sy, rot]：快速移动时被速度拉长的点
export function ellipses(ctx, list, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y, r, sx = 1, sy = 1, rot = 0] of list) {
    ctx.moveTo(x + r * sx * Math.cos(rot), y + r * sx * Math.sin(rot));
    ctx.ellipse(x, y, r * sx, r * sy, rot, 0, Math.PI * 2);
  }
  ctx.fill();
}

// ---------------------------------------------------------------- 整帧的处理

// 闪白：一层白盖上来（S17 量的：v' = v + a(1 − v)，a 逐帧 0.635 → 0.843 → 1）
export function flash(ctx, a, color = PAPER) {
  if (a <= 0) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
}
