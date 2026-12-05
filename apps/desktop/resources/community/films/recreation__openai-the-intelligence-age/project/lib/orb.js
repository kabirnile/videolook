// 光球（原片 S28–S29，全片唯一的颜色）：一个"天空"小球。上半浅青、中线以下深蓝（逐行量的渐变，随球缩放），中线上方
// 一条软白云带（最多 75% 白，分形噪声做毛边），先凹成 V 再平成波纹；从黑点里胀出来（r 107 → 144 一帧），
// 一秒内 ease-out 长到 r 180 后停住。f 从球出现那帧（原片 1324）算起。
// 来自技法复刻：rebuild/lib/c-orb.js。
// 按原片帧号的半径（量的），1350 帧起 180.35
const RADIUS = {
  1324: 144.31, 1325: 146.1, 1326: 149.82, 1327: 154.46, 1328: 157.98, 1329: 160.77, 1330: 162.95, 1331: 164.97,
  1332: 166.5, 1333: 167.94, 1334: 169.31, 1335: 170.23, 1336: 171.28, 1337: 172.36, 1338: 173.23, 1339: 173.8,
  1340: 174.74, 1341: 175.51, 1342: 176.16, 1343: 176.71, 1344: 177.34, 1345: 177.82, 1346: 178.38, 1347: 178.79,
  1348: 179.45, 1349: 179.86,
};
const radiusAt = (k) => RADIUS[k] ?? 180.35;

// 没有云的天空：[高度（半径为单位，−1 顶、1 底）, r, g, b]
const SKY = [[-1, 144, 225, 254], [-0.22, 142, 223, 255], [-0.11, 135, 219, 255], [0, 112, 208, 254], [0.11, 88, 195, 254],
  [0.22, 71, 183, 255], [0.33, 52, 169, 255], [0.45, 27, 145, 254], [0.56, 10, 130, 254], [0.67, 4, 125, 254], [1, 2, 124, 254]];
function sky(v) {
  for (let i = 1; i < SKY.length; i++) {
    if (v <= SKY[i][0]) {
      const [v0, r0, g0, b0] = SKY[i - 1], [v1, r1, g1, b1] = SKY[i], u = Math.max(0, (v - v0) / (v1 - v0));
      return [r0 + (r1 - r0) * u, g0 + (g1 - g0) * u, b0 + (b1 - b0) * u];
    }
  }
  return SKY[SKY.length - 1].slice(1);
}

// 平滑的值噪声和它的分形叠加：云
function hash(i, j) {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}
function fbm(x, y) {
  let s = 0, a = 0.5;
  for (let o = 0; o < 4; o++) { s += a * noise(x, y); x *= 2.03; y *= 2.03; a *= 0.5; }
  return s / 0.9375;
}

// 天空和云按半分辨率算（本来就软），再放大画上；球的边保持锐利
const HALF = 2;
const box = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(372, 372) : Object.assign(document.createElement('canvas'), { width: 372, height: 372 });
const g = box.getContext('2d');

// 云带的中线（半径为单位，负的朝上）：x0 处在 c0，往两边每个半径升 c1（量的）
const BAND = [[1324, -0.3, 0.1, 0], [1328, -0.29, 0.1, 0], [1332, -0.25, 0.2, 0], [1336, -0.05, 0.9, -0.12],
  [1340, -0.08, 0.66, 0], [1344, -0.2, 0.3, 0], [1348, -0.23, 0.2, 0], [1352, -0.24, 0.08, 0], [1370, -0.25, 0.08, 0]];
function band(k) {
  if (k <= BAND[0][0]) return BAND[0].slice(1);
  for (let i = 1; i < BAND.length; i++) {
    if (k <= BAND[i][0]) {
      const a = BAND[i - 1], b = BAND[i], u = (k - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u);
      return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * e);
    }
  }
  return BAND[BAND.length - 1].slice(1);
}

function drawAt(ctx, k, cx, cy) {
  const r = radiusAt(k), t = (k - 1324) / 24, n = Math.ceil(r) + 2, size = Math.ceil((2 * n) / HALF);
  const [c0, c1, x0] = band(k);
  const img = g.createImageData(size, size), px = img.data;
  for (let j = 0; j < size; j++) {
    const y = (j + 0.5) * HALF - n, v = y / r;
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) * HALF - n, d = Math.hypot(x, y);
      const edge = Math.min(1, Math.max(0, (r - d) / HALF + 0.5));
      if (edge <= 0) continue;
      const [sr, sg, sb] = sky(v);
      const u = x / r, line = c0 - c1 * Math.abs(u - x0);
      const c = fbm(u * 2.4 + t * 0.35 + 3.1, v * 5 + 7.3), low = fbm(u * 1.8 - t * 0.2 + 11.7, v * 3.2 + 2.9);
      const a = Math.min(0.75, 0.75 * Math.exp(-(((v - line) / 0.19) ** 2)) * (0.62 + 1.1 * (c - 0.5)))
        + (v > line ? 0.2 * Math.max(0, low - 0.5) * 2 : 0);
      const o = (j * size + i) * 4;
      px[o] = sr + (255 - sr) * a; px[o + 1] = sg + (255 - sg) * a; px[o + 2] = sb + (255 - sb) * a; px[o + 3] = edge * 255;
    }
  }
  g.clearRect(0, 0, box.width, box.height);
  g.putImageData(img, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(box, 0, 0, size, size, cx - n, cy - n, size * HALF, size * HALF);
  ctx.restore();
}

// 第 f 帧的光球（f = 0 是原片 1324），画在 (cx, cy)
export const orbRadius = (f) => radiusAt(1324 + f);
export const orb = (ctx, f, { cx = 960, cy = 540 } = {}) => drawAt(ctx, 1324 + f, cx, cy);
