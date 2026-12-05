// 火花（原片 S16–S17）：一颗白点，停着时大小在 Ø60 / Ø80 / Ø69 之间跳（约 3 帧一轮）；动起来拉成沿路径的拖影胶囊
// （宽 70–83 px），从上一帧的位置拉到这一帧：后端利落，前端最后 35 px 渐隐到 0.6，像被自己的速度抹开的点。
// key：[x, y, r] 是停着的点；[后 x, 后 y, 前 x, 前 y, 宽] 是拖影。
// 来自技法复刻：rebuild/lib/b-spark.js。
export function spark(ctx, key, color = '#fff') {
  if (!key) return;
  if (key.length === 3) {
    const [x, y, r] = key;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const [bx, by, fx, fy, w] = key;
  const r = w / 2, ang = Math.atan2(fy - by, fx - bx), ux = Math.cos(ang), uy = Math.sin(ang);
  const len = Math.hypot(fx - bx, fy - by) + w;
  const g = ctx.createLinearGradient(bx - ux * r, by - uy * r, fx + ux * r, fy + uy * r);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(Math.max(0, (len - 35) / len), 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0.6)');
  ctx.fillStyle = color === '#fff' ? g : color;
  ctx.beginPath();
  ctx.arc(bx, by, r, ang + Math.PI / 2, ang - Math.PI / 2);
  ctx.arc(fx, fy, r, ang - Math.PI / 2, ang + Math.PI / 2);
  ctx.closePath();
  ctx.fill();
}
