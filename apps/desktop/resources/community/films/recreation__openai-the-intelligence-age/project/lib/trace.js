// 点线（原片 S24–S25 电路）：沿路径每 16.4 px 一个点（45° 线上横竖各 11.6），r 5.95，白点黑底。走线从芯片往外长：
// 每条线每帧亮 1–2 个新点，新点一下子全大；各条线自己的时候开始长。然后镜头先慢后猛地推进：9 帧从 ×1.002 到 ×1.3，
// 再 3 帧到 ×6，一边推一边往 (960, 540) 滑几个像素。
// 原片那块板（5147 个点和每个点亮起的帧）是美术，逐点读回在 data/S25-chip.json；我们自己的走线用 traces() 铺。
import { clamp } from './core.js';

export const STEP = 16.4, R = 5.95;

// 原片推进逐帧 [倍数, 绕哪一点放大 x, y, 点半径]（1109–1121，逐帧拟合）
export const BOARD_PUSH = [[1.00225, 954.15, 539.49, 5.907], [1.00786, 934.83, 501.63, 5.886], [1.01691, 944.53, 526.53, 5.875],
  [1.03069, 951.7, 533.77, 5.903], [1.05074, 955.3, 534.81, 5.863], [1.07973, 956.97, 536.79, 5.885], [1.1225, 958.14, 537.78, 5.878],
  [1.18909, 958.81, 538.81, 5.82], [1.30611, 959.13, 539.17, 5.823], [1.58448, 959.6, 539.57, 5.765], [3.1945, 959.88, 539.88, 5.667],
  [4.96596, 959.93, 539.99, 5.582], [6.03066, 960.0, 540.03, 5.605]];

// 一块板：每个点 [x, y, 亮起的帧]。dots(k, push) 是第 k 帧已经亮的点；push = [倍数, cx, cy, r]（不推进时 [1, 960, 540, R]）
function boardOf(points) {
  return {
    points,
    dots(k, [s, cx, cy, r0] = [1, 960, 540, R]) {
      const r = r0 * s, out = [];
      for (const [x0, y0, on] of points) {
        if (on > k) continue;
        const x = cx + (x0 - cx) * s, y = cy + (y0 - cy) * s;
        if (x > -r && x < 1920 + r && y > -r && y < 1080 + r) out.push([x, y, r]);
      }
      return out;
    },
  };
}

// 原片的板：{ x: [...], y: [...]（×10 存）, on: [...] }
export async function board(src) {
  const d = await (await fetch(src)).json();
  return boardOf(d.on.map((on, i) => [d.x[i] / 10, d.y[i] / 10, on]));
}

// 我们自己的走线：polylines 是 [[x, y], …] 的列表，每条从根部开始；沿路径每 step 一个点，
// 第 i 条线从 starts[i] 帧开始长，每帧亮 rate 个点（原片 1–2）
export function traces(polylines, { step = STEP, starts = [], rate = 1.5 } = {}) {
  const points = [];
  polylines.forEach((pl, n) => {
    let carry = 0, count = 0;
    for (let i = 1; i < pl.length; i++) {
      const [x0, y0] = pl[i - 1], [x1, y1] = pl[i], len = Math.hypot(x1 - x0, y1 - y0);
      let d = carry;
      for (; d <= len; d += step, count++) {
        const u = d / len;
        points.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, (starts[n] ?? 0) + Math.floor(count / rate)]);
      }
      carry = d - len;
    }
  });
  return boardOf(points);
}
