// 点从一种排列走到下一种：部件合拢（猎人登场）、星聚成球再熔成一个点。原片里点不会"四面八方乱飞"：看着像飞进来的，
// 其实是一个个部件从画面边上合拢。
import { rand, clamp, lerp, ease, keys, perFrame } from './core.js';
import { ASSEMBLE } from './presets.js';

// ---------------------------------------------------------------- 部件合拢（原片 S02→S03 猎人登场，147–152 帧，量的）

// 留下的点（seeds）原地不动，变成新图形的一部分：每颗走到 follow 里对应那个位置最近的目标点（原片是它们在 153 帧被跟到的
// 位置）。其余目标点分两路合拢：分界线 split 以上的从画面上沿落下，先横向撑开 1.65 倍、边落边往 cx 收；以下的从下面升上来。
// 每颗点带一点偏移（45 px，逐帧收到 0）。所有点（连留下的）每帧一样大，一起缩小（ASSEMBLE 的半径，乘 scale）。
// 返回 at(f)：f = 0 是合拢前（只有 seeds），1–5 是合拢中，6 起就是 targets。
export function assemble(targets, { seeds = [], follow = seeds, cx = 960, split = 640, seed = 5, scale = 1, steps = ASSEMBLE } = {}) {
  const taken = new Set();
  const to = follow.map(([x, y]) => {
    let best = -1, bd = Infinity;
    targets.forEach(([tx, ty], i) => { const d = Math.hypot(tx - x, ty - y); if (!taken.has(i) && d < bd) { bd = d; best = i; } });
    taken.add(best);
    return best;
  });
  const rnd = rand(seed);
  const parts = targets.map(() => {
    const a = rnd() * Math.PI * 2, m = Math.sqrt(-2 * Math.log(Math.max(rnd(), 1e-9)));   // 二维高斯偏移
    return [Math.cos(a) * m, Math.sin(a) * m, 0.8 + 0.4 * rnd()];
  });
  return (f) => {
    f = Math.round(f);
    if (f <= 0) return seeds;
    if (f > steps.length) return targets;
    const [spread, togo, sg, r0] = steps[f - 1], r = r0 * scale, e = ease.out(clamp(f / (steps.length + 1))), out = [];
    targets.forEach(([x, y], i) => {
      if (taken.has(i)) return;
      const [ux, uy, k] = parts[i];
      out.push([cx + spread * (x - cx) + sg * ux, y + (y < split ? -togo : togo) * k + sg * uy, r]);
    });
    seeds.forEach(([x, y], c) => { const [tx, ty] = targets[to[c]]; out.push([lerp(x, tx, e), lerp(y, ty, e), r]); });
    return out;
  };
}

// ---------------------------------------------------------------- 星聚成球（原片 S28，1277 帧起，量的）

// 300 颗星均匀分布在球面上，正面看、前后两半都看得见；球比画面大得多时只有几颗在画面里，然后越缩越快
// （半径 1880 → 304，24 帧），星同时变大（中位 3.9 → 7.8）；然后所有星熔成一个白点（r 258），ease-out 缩到 92；
// 画面翻成白底，黑点 r 88.6 停 10 帧，再胀到 107（变成光球）。
const SPHERE = [1880, 1849, 1819, 1740, 1700, 1634, 1518, 1364, 1309, 1215, 1147, 1110, 1057, 1022, 981, 919, 805, 705, 618, 534, 478, 431.4, 384.8, 340.7, 303.9];
const SWELL = [[0, 3.9], [3, 4.45], [6, 5.0], [9, 6.1], [13, 6.8], [18, 7.38], [22, 7.4], [23, 7.63], [24, 7.83]];
export const MELT = [258.51, 176.12, 124.37, 111.4, 106.0, 103.42, 102.28, 98.75, 95.46, 92.14];
const STARS = (() => {
  const r = rand(2468), out = [];
  for (let i = 0; i < 300; i++) {
    const z = 1 - (2 * (i + 0.5)) / 300, phi = i * 2.399963 + r() * 0.6, rr = Math.sqrt(1 - z * z);
    out.push([rr * Math.cos(phi), rr * Math.sin(phi), 3.5 + 7.5 * r() ** 1.6]);
  }
  return out;
})();
// f：从开始聚拢算起的帧（0–24 聚成球，25–34 熔成一个白点）。返回 { stars } 或 { dot: [x, y, r] }
export function gather(f, { cx = 960, cy = 540, scale = 1 } = {}) {
  if (f >= 25) return { dot: [cx, cy, perFrame(MELT, f - 25) * scale] };
  const R = perFrame(SPHERE, f) * scale, grow = keys(SWELL, f, (u) => u) / 5.97, out = [];
  for (const [x, y, s] of STARS) {
    const px = cx + x * R, py = cy + y * R, r = s * grow * scale;
    if (px > -r && px < 1920 + r && py > -r && py < 1080 + r) out.push([px, py, r]);
  }
  return { stars: out };
}
// 35 帧起画面翻成白底，黑点 r 88.6；45、46 帧胀到 94.07、107.3（接光球）
export const TURN_AT = 35;
export const turnedRadius = (f) => ({ 45: 94.07, 46: 107.3 })[f] ?? 88.6;
