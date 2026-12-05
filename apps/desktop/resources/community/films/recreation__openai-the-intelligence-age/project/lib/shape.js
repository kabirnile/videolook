// 描出来的矢量形状（原片 S31 标志）：把画面描成路径（make/c-trace-shape.py：marching squares + 化简），按路径画实心。
// 进场：从转了 14.2°、0.935 大小 ease-out 转回 0°、1.0，用 14 帧，然后停住（SETTLE 每帧一组 [大小, 角度°]）。
// 来自技法复刻：rebuild/lib/c-logo.js。
export const SETTLE = [[0.935, 14.2], [0.956, 10.4], [0.972, 7.0], [0.979, 6.0], [0.984, 5.0], [0.988, 4.4], [0.993, 2.8],
  [0.995, 2.4], [0.997, 2.0], [0.998, 1.6], [1.001, 1.2], [1.001, 0.8], [1.001, 0.8], [1.001, 0.8]];
export const settleAt = (f) => SETTLE[f] ?? [1, 0];

// src: { d: SVG 路径, unit: 路径单位到像素 }。draw 画在 (x, y)，scale 大小，turn 角度（度）
export async function shape(src) {
  const d = await (await fetch(src)).json();
  const path = new Path2D(d.d);
  return {
    draw(ctx, { x = 961, y = 540, scale = 1, turn = 0, color = '#000' } = {}) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((turn * Math.PI) / 180);
      ctx.scale(d.unit * scale, d.unit * scale);
      ctx.fillStyle = color;
      ctx.fill(path, 'evenodd');
      ctx.restore();
    },
  };
}
