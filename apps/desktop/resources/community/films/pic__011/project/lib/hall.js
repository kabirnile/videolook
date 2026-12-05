// The hall: a three-window checkout at night, drawn in perspective.
// Everything here is a pure function of t.

export const W = 1920, H = 1080;

export class Cam {
  constructor(o) {
    this.x = o.x; this.y = o.y; this.z = o.z;
    this.yaw = o.yaw || 0; this.pitch = o.pitch || 0; this.f = o.f || 1000;
  }
  project(px, py, pz) {
    const dx = px - this.x, dy = py - this.y, dz = pz - this.z;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const x1 = dx * cy - dz * sy;
    const z1 = dx * sy + dz * cy;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const y2 = dy * cp - z1 * sp;
    const z2 = dy * sp + z1 * cp;
    const s = this.f / Math.max(z2, 0.05);
    return { x: W / 2 + x1 * s, y: H / 2 - y2 * s, s, z: z2, ok: z2 > 0.08 };
  }
}

export function pathQuad(ctx, p) {
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath();
}

export function drawWall(ctx, cam, opt = {}) {
  const q = [cam.project(-18, 0, 13.2), cam.project(18, 0, 13.2), cam.project(18, 5.0, 13.2), cam.project(-18, 5.0, 13.2)];
  const g = ctx.createLinearGradient(0, q[3].y, 0, q[0].y);
  g.addColorStop(0, opt.top || "#081220");
  g.addColorStop(1, opt.bottom || "#0A1624");
  pathQuad(ctx, q);
  ctx.fillStyle = g;
  ctx.fill();
}

export function drawFloor(ctx, cam, opt = {}) {
  const g = ctx.createLinearGradient(0, H * 0.30, 0, H);
  g.addColorStop(0, opt.far || "#102438");
  g.addColorStop(0.30, opt.mid || "#0D1F30");
  g.addColorStop(1, opt.near || "#081320");
  const q = [cam.project(-18, 0, 0.5), cam.project(18, 0, 0.5), cam.project(18, 0, 26), cam.project(-18, 0, 26)];
  pathQuad(ctx, q);
  ctx.fillStyle = g;
  ctx.fill();

  const c = cam.project(0, 0, 8.0);
  const sg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, 1000);
  sg.addColorStop(0, "rgba(120,150,180,0.075)");
  sg.addColorStop(1, "rgba(90,130,170,0)");
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
}

export function drawReflections(ctx, cam, windows) {
  for (const w of windows) {
    const z = w.z ?? 9.4, x = w.x, hw = (w.w ?? 1.45) / 2;
    const p1 = cam.project(x - hw, 0.01, z);
    const p2 = cam.project(x + hw, 0.01, z);
    const p3 = cam.project(x + hw * 1.55, 0.01, z - 4.2);
    const p4 = cam.project(x - hw * 1.55, 0.01, z - 4.2);
    const g = ctx.createLinearGradient(0, p1.y, 0, p4.y);
    g.addColorStop(0, "rgba(248,214,164,0.16)");
    g.addColorStop(0.45, "rgba(238,196,140,0.05)");
    g.addColorStop(1, "rgba(238,196,140,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
    ctx.closePath(); ctx.fill();
  }
}

export function drawWindow(ctx, cam, o) {
  const x = o.x, z = o.z ?? 9.4, w = o.w ?? 1.5;
  const y0 = 0.95, y1 = 2.32;
  const glow = o.glow ?? 1;

  const c = cam.project(x, 1.7, z);
  const rr = Math.max(220, 3.0 * c.s);
  const g = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, rr);
  g.addColorStop(0, `rgba(247,205,146,${0.32 * glow})`);
  g.addColorStop(0.4, `rgba(230,166,98,${0.12 * glow})`);
  g.addColorStop(1, "rgba(230,166,98,0)");
  ctx.fillStyle = g;
  ctx.fillRect(c.x - rr, c.y - rr, rr * 2, rr * 2);

  const topL = cam.project(x - w * 0.5, y1, z);
  const topR = cam.project(x + w * 0.5, y1, z);
  const botL = cam.project(x - w * 0.95, 0.02, z + 2.1);
  const botR = cam.project(x + w * 0.95, 0.02, z + 2.1);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 7; k++) {
    const u = k / 6;
    const spread = 0.35 + 1.05 * u;
    const a = (0.030 - Math.abs(u - 0.45) * 0.042) * glow;
    if (a <= 0) continue;
    const tl = cam.project(x - w * 0.5 * (0.9 + 0.12 * u), y1, z);
    const tr = cam.project(x + w * 0.5 * (0.9 + 0.12 * u), y1, z);
    const bl = cam.project(x - w * 0.5 * spread * 2.0, 0.02, z + 2.2);
    const br = cam.project(x + w * 0.5 * spread * 2.0, 0.02, z + 2.2);
    const cg = ctx.createLinearGradient(0, tl.y, 0, bl.y);
    cg.addColorStop(0, `rgba(250,210,154,${a})`);
    cg.addColorStop(0.55, `rgba(244,198,140,${a * 0.55})`);
    cg.addColorStop(1, "rgba(244,198,140,0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  const q = [cam.project(x - w / 2, y0, z), cam.project(x + w / 2, y0, z), cam.project(x + w / 2, y1, z), cam.project(x - w / 2, y1, z)];
  const ig = ctx.createLinearGradient(0, q[3].y, 0, q[0].y);
  ig.addColorStop(0, `rgba(255,238,208,${0.98 * glow})`);
  ig.addColorStop(0.30, `rgba(247,214,166,${0.97 * glow})`);
  ig.addColorStop(0.62, `rgba(214,158,96,${0.95 * glow})`);
  ig.addColorStop(1, `rgba(120,78,42,${0.95 * glow})`);
  pathQuad(ctx, q);
  ctx.fillStyle = ig;
  ctx.fill();

  ctx.save();
  pathQuad(ctx, q); ctx.clip();
  const vg = ctx.createRadialGradient(c.x, c.y, (q[1].x - q[0].x) * 0.16, c.x, c.y, (q[1].x - q[0].x) * 0.72);
  vg.addColorStop(0, "rgba(60,30,10,0)");
  vg.addColorStop(1, "rgba(45,24,10,0.5)");
  ctx.fillStyle = vg;
  ctx.fillRect(q[0].x - 20, q[3].y - 20, q[1].x - q[0].x + 40, q[0].y - q[3].y + 40);
  ctx.restore();

  // counter band inside the bay
  {
    const b0 = 0.95, b1 = 1.30;
    const bq = [cam.project(x - w / 2, b0, z - 0.02), cam.project(x + w / 2, b0, z - 0.02),
                cam.project(x + w / 2, b1, z - 0.02), cam.project(x - w / 2, b1, z - 0.02)];
    const bg2 = ctx.createLinearGradient(0, bq[3].y, 0, bq[0].y);
    bg2.addColorStop(0, "rgba(58,44,30,0.96)");
    bg2.addColorStop(1, "rgba(32,24,18,0.98)");
    pathQuad(ctx, bq); ctx.fillStyle = bg2; ctx.fill();
    ctx.strokeStyle = "rgba(255,228,184,0.35)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bq[3].x, bq[3].y); ctx.lineTo(bq[2].x, bq[2].y); ctx.stroke();
  }

  if (o.clerk !== false) {
    const h = 1.70 * c.s;
    ctx.save();
    pathQuad(ctx, q); ctx.clip();
    ctx.translate(c.x + (o.dx || 0) * c.s, q[0].y + h * 0.46);
    const path = personPath(h);
    ctx.fillStyle = `rgba(26,15,8,${0.74 * glow})`;
    ctx.fill(path);
    ctx.strokeStyle = `rgba(255,226,178,${0.18 * glow})`;
    ctx.lineWidth = Math.max(1, h * 0.005);
    ctx.stroke(path);
    ctx.restore();
  }

  ctx.strokeStyle = "rgba(8,10,12,0.95)";
  ctx.lineWidth = Math.max(2, 0.03 * c.s);
  pathQuad(ctx, q);
  ctx.stroke();
  ctx.strokeStyle = `rgba(255,236,200,${0.18 * glow})`;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(q[3].x, q[3].y); ctx.lineTo(q[2].x, q[2].y); ctx.stroke();

  const fp = cam.project(x, 0, z + 0.85);
  const rx = 1.5 * fp.s;
  const fg = ctx.createRadialGradient(fp.x, fp.y, 0, fp.x, fp.y, rx);
  fg.addColorStop(0, `rgba(250,212,158,${0.15 * glow})`);
  fg.addColorStop(0.55, `rgba(250,212,158,${0.045 * glow})`);
  fg.addColorStop(1, "rgba(250,212,158,0)");
  ctx.save(); ctx.translate(fp.x, fp.y); ctx.scale(1, 0.36); ctx.translate(-fp.x, -fp.y);
  ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fp.x, fp.y, rx, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawCounter(ctx, cam, o) {
  const x = o.x, z = o.z ?? 9.4, hw = (o.w ?? 1.8) / 2, d = 0.78, top = 0.95;
  const f = [cam.project(x - hw, 0, z - d), cam.project(x + hw, 0, z - d), cam.project(x + hw, top, z - d), cam.project(x - hw, top, z - d)];
  const fg = ctx.createLinearGradient(0, f[3].y, 0, f[0].y);
  fg.addColorStop(0, "#12151A");
  fg.addColorStop(1, "#05070A");
  pathQuad(ctx, f); ctx.fillStyle = fg; ctx.fill();
  const t = [cam.project(x - hw, top, z - d), cam.project(x + hw, top, z - d), cam.project(x + hw, top, z - 0.06), cam.project(x - hw, top, z - 0.06)];
  const tg = ctx.createLinearGradient(0, t[2].y, 0, t[0].y);
  tg.addColorStop(0, "rgba(40,35,30,0.98)");
  tg.addColorStop(1, "rgba(18,18,17,0.98)");
  pathQuad(ctx, t); ctx.fillStyle = tg; ctx.fill();
  ctx.strokeStyle = "rgba(255,222,176,0.26)";
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(t[2].x, t[2].y); ctx.lineTo(t[3].x, t[3].y); ctx.stroke();
}

// A person seen from behind: head, shoulders, coat, legs.
export function personPath(h, opt = {}) {
  const P = new Path2D();
  const sw = (opt.shoulder ?? 1) * h;
  P.ellipse(0, -0.935 * h, 0.052 * h, 0.063 * h, 0, 0, Math.PI * 2);
  P.moveTo(-0.046 * h, -0.862 * h);
  P.bezierCurveTo(-0.095 * h, -0.848 * h, -0.121 * sw, -0.828 * h, -0.127 * sw, -0.788 * h);
  P.bezierCurveTo(-0.138 * sw, -0.716 * h, -0.136 * sw, -0.618 * h, -0.126 * sw, -0.556 * h);
  P.bezierCurveTo(-0.120 * sw, -0.518 * h, -0.108 * h, -0.498 * h, -0.099 * h, -0.470 * h);
  P.bezierCurveTo(-0.088 * h, -0.512 * h, -0.090 * h, -0.556 * h, -0.092 * h, -0.596 * h);
  P.lineTo(-0.079 * h, -0.512 * h);
  P.lineTo(0.079 * h, -0.512 * h);
  P.bezierCurveTo(0.090 * h, -0.566 * h, 0.088 * h, -0.516 * h, 0.099 * h, -0.470 * h);
  P.bezierCurveTo(0.108 * h, -0.498 * h, 0.120 * sw, -0.518 * h, 0.126 * sw, -0.556 * h);
  P.bezierCurveTo(0.136 * sw, -0.618 * h, 0.138 * sw, -0.716 * h, 0.127 * sw, -0.788 * h);
  P.bezierCurveTo(0.121 * sw, -0.828 * h, 0.095 * h, -0.848 * h, 0.046 * h, -0.862 * h);
  P.closePath();
  P.moveTo(-0.078 * h, -0.525 * h);
  P.bezierCurveTo(-0.075 * h, -0.36 * h, -0.064 * h, -0.18 * h, -0.059 * h, 0);
  P.lineTo(-0.013 * h, 0);
  P.lineTo(-0.016 * h, -0.505 * h);
  P.closePath();
  P.moveTo(0.078 * h, -0.525 * h);
  P.bezierCurveTo(0.075 * h, -0.36 * h, 0.064 * h, -0.18 * h, 0.059 * h, 0);
  P.lineTo(0.013 * h, 0);
  P.lineTo(0.016 * h, -0.505 * h);
  P.closePath();
  if (opt.bag) {
    P.moveTo(0.010 * h, -0.470 * h);
    P.lineTo(0.128 * h, -0.470 * h);
    P.lineTo(0.146 * h, -0.318 * h);
    P.lineTo(0.000 * h, -0.318 * h);
    P.closePath();
    P.moveTo(0.046 * h, -0.470 * h);
    P.quadraticCurveTo(0.070 * h, -0.508 * h, 0.094 * h, -0.470 * h);
    P.lineTo(0.094 * h, -0.462 * h);
    P.quadraticCurveTo(0.070 * h, -0.494 * h, 0.046 * h, -0.462 * h);
    P.closePath();
  }
  return P;
}

export function drawPerson(ctx, cam, o) {
  const p = cam.project(o.x, 0, o.z);
  if (!p.ok) return;
  const h = (o.h || 1.72) * p.s;
  if (h < 4) return;
  const seed = o.seed || 0;
  const sway = Math.sin((o.t || 0) * 0.85 + seed * 6.1) * 0.004 * h;
  const lean = Math.sin((o.t || 0) * 0.47 + seed * 2.3) * 0.006 * h;
  const alpha = o.alpha == null ? 1 : o.alpha;
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.save();
  ctx.translate(p.x, p.y + h * 0.012);
  ctx.scale(1, 0.20);
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.22);
  sg.addColorStop(0, "rgba(0,0,0,0.55)");
  sg.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(0, 0, h * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.translate(p.x, p.y + sway);
  ctx.transform(1, 0, lean / h, 1, 0, 0);

  const path = personPath(h, { shoulder: o.sw || 1, bag: o.bag });
  const bodyG = ctx.createLinearGradient(0, -h, 0, 0);
  bodyG.addColorStop(0, o.color || "rgba(8,14,22,0.99)");
  bodyG.addColorStop(1, "rgba(2,5,9,0.99)");
  ctx.fillStyle = bodyG;
  ctx.fill(path);

  if (h > 34) {
    ctx.save();
    ctx.clip(path);
    ctx.globalCompositeOperation = "lighter";
    const g2 = ctx.createLinearGradient(-0.02 * h, 0, 0.16 * h, 0);
    g2.addColorStop(0, "rgba(255,220,170,0)");
    g2.addColorStop(0.74, "rgba(255,220,170,0)");
    g2.addColorStop(0.91, `rgba(110,78,46,${0.5 * (o.rim ?? 1)})`);
    g2.addColorStop(1, `rgba(150,108,64,${0.9 * (o.rim ?? 1)})`);
    ctx.fillStyle = g2;
    ctx.fillRect(-h * 0.3, -h, h * 0.6, h);
    ctx.restore();
  }
  ctx.restore();
}

export function drawHaze(ctx, cam, list) {
  for (const h of list) {
    const p = cam.project(h.x, h.y, h.z);
    if (!p.ok) continue;
    const r = h.r * p.s;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(${h.c || "190,205,225"},${h.a})`);
    g.addColorStop(1, `rgba(${h.c || "190,205,225"},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  }
}

export function vignette(ctx, strength = 1, tint = "5,10,18") {
  const g = ctx.createRadialGradient(W * 0.5, H * 0.46, H * 0.22, W * 0.5, H * 0.5, H * 0.92);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(${tint},${0.72 * strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

let grainCanvas = null;
export function makeGrain() {
  const c = document.createElement("canvas");
  c.width = 480; c.height = 270;
  const g = c.getContext("2d");
  const img = g.createImageData(480, 270);
  let s = 1234567;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const v = 128 + ((s >> 16) % 90) - 45;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainCanvas = c;
  return c;
}
export function drawGrain(ctx, alpha = 0.05, t = 0) {
  if (!grainCanvas) makeGrain();
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "overlay";
  const off = (Math.floor(t * 24) % 7) * 3;
  for (let x = -off; x < W; x += 480) for (let y = -off; y < H; y += 270) ctx.drawImage(grainCanvas, x, y);
  ctx.restore();
}
