// 三维里的点：点放在三维空间里、透过透视镜头看，近大远小（田垄、DNA、星爆隧道、聚成球）。
// 来自技法复刻：rebuild/lib/dots.js（camera）、c-dna.js、c-tunnel.js。
import { W, H, rand, clamp, keys } from './core.js';

// 针孔相机：在 eye 看向 at。project([x, y, z]) → [屏上 x, 屏上 y, 深度, 缩放]：那里一个大小 s 的点在屏上是 s·缩放 px。
// 世界里 y 朝上，屏上朝下。原片 S12 远景的点是贴在三维场景上的点云（复刻没重做那段），就是这样投影
export function camera({ eye, at, up = [0, 1, 0], fov = 50, cx = W / 2, cy = H / 2 }) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
  const f = norm(sub(at, eye)), r = norm(cross(f, up)), u = cross(r, f);
  const focal = (H / 2) / Math.tan((fov * Math.PI) / 360);
  return {
    focal,
    project(p) {
      const d = sub(p, eye);
      const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
      if (z <= 1e-3) return null;
      const x = d[0] * r[0] + d[1] * r[1] + d[2] * r[2], y = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
      const s = focal / z;
      return [cx + x * s, cy - y * s, z, s];
    },
  };
}


// ---------------------------------------------------------------- 双螺旋（S21，拟合原片的结构和镜头）
const DX = 960, DY = 540;

// 参数：[轴上看向哪, 方位角, 仰角, 距离, 滚转, 焦距 px, 每步沿轴, 每步转, 第二条链差多少, 相位, 链上点的大小, 横档点的大小]
export function helix([tx, az, el, D, roll, f, p, psi, delta, phi0, s1, s2], { rungs = 6, from = -40, to = 40 } = {}) {
  const d = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
  const eye = [tx + D * d[0], D * d[1], D * d[2]], fwd = [-d[0], -d[1], -d[2]];
  const up0 = Math.abs(d[2]) < 0.95 ? [0, 0, 1] : [0, 1, 0];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let right = cross(fwd, up0);
  const n = Math.hypot(...right);
  right = right.map((v) => v / n);
  let up = cross(right, fwd);
  const c = Math.cos(roll), s = Math.sin(roll);
  [right, up] = [right.map((v, i) => v * c + up[i] * s), right.map((v, i) => -v * s + up[i] * c)];
  const out = [];
  const put = (X, Y, Z, size) => {
    const rx = X - eye[0], ry = Y - eye[1], rz = Z - eye[2];
    const z = rx * fwd[0] + ry * fwd[1] + rz * fwd[2];
    if (z <= 0.05) return;
    const x = rx * right[0] + ry * right[1] + rz * right[2], y = rx * up[0] + ry * up[1] + rz * up[2];
    out.push([DX + (f * x) / z, DY - (f * y) / z, (f * size) / z]);
  };
  for (let i = from; i <= to; i++) {
    const X = i * p, a = phi0 + i * psi;
    const A = [X, Math.cos(a), Math.sin(a)], B = [X, Math.cos(a + delta), Math.sin(a + delta)];
    put(...A, s1);
    put(...B, s1);
    for (let j = 1; j <= rungs; j++) {
      const t = j / (rungs + 1);
      put(A[0], A[1] * (1 - t) + B[1] * t, A[2] * (1 - t) + B[2] * t, s2);
    }
  }
  return out.filter(([x, y, r]) => r > 0.2 && x > -r && x < 1920 + r && y > -r && y < 1080 + r);
}

// 原片两段镜头的参数（拟合原片的结构和镜头，按上面的顺序）。螺旋原地转：每帧给相位（第 10 个数）加 HELIX_TURN
export const HELIX_CLOSE = [0, -1.417, -0.9, 4.5, -0.4494, 3400, 0.3156, 0.2508, 4.0988, 3.6652, 0.128, 0.047];   // 近景 888–896
export const HELIX_WIDE = [-0.00873, -1.41697, -0.48109, 8.63603, -0.44942, 3400, 0.31561, 0.25081, 4.0988, -0.25, 0.128, 0.047]; // 全景 897–908
export const HELIX_TURN = 0.04;
// 近景开头 4 帧画面往右下滑的位移（px）
export const HELIX_SLIDE = [[-121, -124], [-75, -77], [-45, -46], [-30, -31]];

// ---------------------------------------------------------------- 星爆隧道（S26–S27）
// 原片帧号写在里面（1197–1271）；用 tunnelAt(f) 从隧道打开那一帧（原片 1197）算起取第 f 帧。
const TW = 1920, TH = 1080, TX = 960, TY = 540;
// 四种线：b 是相邻点 1/距离 的差，a 是每 px 距离的点半径，p 是 1212 帧时点的位置，end 是 1216 帧时线的远端离中心多远（px）
const KIND = {
  A: { b: 4.7e-5, a: 0.003, p: -0.393, end: 491.1 },
  B: { b: 7.6e-5, a: 0.0047, p: 0.465, end: 304.8 },
  C: { b: 4.1e-5, a: 0.0026, p: -0.211, end: 561.5 },
  D: { b: 9.75e-5, a: 0.0072, p: -0.238, end: 158.6, uneven: true },
};
const QUARTER = [[9, 'A'], [18, 'B'], [30, 'C'], [44, 'D'], [58, 'C'], [71, 'B'], [80, 'A']];
export const LANES = [];
for (const [deg, kind] of QUARTER) {
  for (const a of [deg, 180 - deg, 180 + deg, 360 - deg]) LANES.push({ th: (a * Math.PI) / 180, kind, seed: LANES.length + 1 });
}

// 从 1212 帧起点走了多少步：每帧 0.3，加速到 0.6（量的）
const SPEED = { 1212: 0.3, 1213: 0.3, 1214: 0.41, 1215: 0.46, 1216: 0.46, 1217: 0.5, 1218: 0.52, 1219: 0.55, 1220: 0.57,
  1221: 0.59, 1222: 0.6, 1223: 0.61, 1224: 0.64, 1225: 0.64, 1226: 0.63, 1227: 0.6 };
export function travel(k) {
  let T = 0;
  if (k >= 1212) for (let f = 1212; f < k; f++) T += SPEED[f] ?? 0.6;
  else for (let f = k; f < 1212; f++) T -= 0.3;
  return T;
}

// 开头的波浪：每条线沿着自己左右摆（对数距离上的正弦，最多 14°），摆动往外传，1214 帧前摆平
function swing(k, rho, lane) {
  const w = clamp((1214 - k) / 14);
  if (w <= 0) return 0;
  const e = w * w * (3 - 2 * w);
  return 0.245 * e * Math.sin((2 * Math.PI * Math.log(rho)) / 3 - 0.45 * (k - 1197) + lane.seed * 2.3);
}

// 对角线的线一度摆得很近：1204–1208 帧前后点胀大 60%，1214 帧前回来
const CLOSE = [[1200, 1], [1204, 1.6], [1208, 1.6], [1214, 1]];
const close = (k, kind) => (kind === 'D' ? keys(CLOSE, k) : 1);

// 结尾线散成星：每个点各自偏离自己的线，有些熄掉
const drift = (k) => 0.35 * clamp((k - 1232) / 30) ** 1.5;
const thin = (k) => 0.6 * clamp((k - 1236) / 30);

// 原片第 k 帧隧道的点：[x, y, r]
export function tunnel(k) {
  const T = travel(k), T0 = travel(1216), out = [];
  for (const lane of LANES) {
    const K = KIND[lane.kind];
    const ph = K.p - T;                                   // u = b·(m + ph)；m 是点固定的编号
    const uMin = 1 / 1250;                                // 出画
    const uEnd = 1 / K.end - K.b * (T - T0);              // 线的远端，跟着一起往外飞
    const m0 = Math.ceil(uMin / K.b - ph), m1 = Math.floor(uEnd / K.b - ph);
    const c = Math.cos(lane.th), s = Math.sin(lane.th);
    const big = close(k, lane.kind), off = drift(k), gone = thin(k);
    for (let m = m0; m <= m1; m++) {
      const rnd = rand(lane.seed * 104729 + m * 7919);
      const h1 = rnd(), h2 = rnd(), h3 = rnd();
      if (h2 < gone) continue;
      let u = K.b * (m + ph);
      if (K.uneven) u *= 0.75 + 0.5 * h3;
      const rho = 1 / u;
      const d = swing(k, rho, lane) + (h1 - 0.5) * 2 * off;
      const cd = Math.cos(lane.th + d), sd = Math.sin(lane.th + d);
      const x = TX + rho * (d ? cd : c), y = TY - rho * (d ? sd : s), r = K.a * rho * big;
      if (x < -r || x > TW + r || y < -r || y > TH + r || r < 0.25) continue;
      out.push([x, y, r]);
    }
  }
  return out;
}

// 隧道打开时列碎成的星（1195–1205 帧），慢慢熄掉
export function strayStars(k) {
  const a = clamp((1205 - k) / 10);
  if (a <= 0) return [];
  const r = rand(4242), out = [];
  for (let i = 0; i < 420; i++) {
    const x = r() * TW, y = r() * TH, size = 1 + r() * 2.2, drift = 1 + 0.02 * (k - 1195);
    if (r() < a) out.push([TX + (x - TX) * drift, TY + (y - TY) * drift, size]);
  }
  return out;
}

// 线留下的星（1236 帧起）：到 1258 帧约 120 颗，慢慢往外漂
export function leftStars(k) {
  const n = Math.round(120 * clamp((k - 1236) / 22) ** 0.8);
  const r = rand(9090), out = [];
  for (let i = 0; i < 160; i++) {
    const a = r() * Math.PI * 2, d = 120 + r() * 1000, size = 1.5 + r() ** 2 * 5.5, born = r();
    if (i >= n) continue;
    const grow = 1 + 0.012 * (k - 1236);
    const x = TX + Math.cos(a) * d * grow * 1.05, y = TY + Math.sin(a) * d * grow * 0.62;
    if (x > -10 && x < TW + 10 && y > -10 && y < TH + 10) out.push([x, y, size * (0.6 + 0.4 * born)]);
  }
  return out;
}

export const tunnelAt = (f) => tunnel(1197 + f);
export const tunnelStrays = (f) => strayStars(1195 + f);
export const tunnelLeft = (f) => leftStars(1197 + f);
