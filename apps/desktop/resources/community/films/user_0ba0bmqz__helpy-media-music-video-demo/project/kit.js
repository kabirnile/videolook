// What the finished shots share: the song's word times, a pen that writes, the spark and its jar,
// and the lens every picture goes through (wet-floor reflections, glow, halation, grain).
// A shot paints its picture on ordinary 2D sheets, as a pure function of the film second; the lens films them.
import { L, clamp, ramp, ease, lerp, hash } from "./draft.js";
export { L, clamp, ramp, ease, lerp, hash };

export const W = 1920, H = 1080;
export const sheet = (w = W, h = H) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
export const rnd = (n, a = 0, b = 1) => a + (b - a) * hash(n);          // a fixed "random" between a and b

// ---------------------------------------------------------------- type

let PEN;
/** Loads the typefaces and the pen's handwriting; a shot waits for this before it draws. */
export const type = () => Promise.all([
  new FontFace("Libre Baskerville", "url(assets/fonts/LibreBaskerville-Italic.ttf)", { style: "italic" }).load().then(f => document.fonts.add(f)),
  fetch("assets/fonts/hershey-script.json").then(r => r.json()).then(j => PEN = j.glyphs),
]);

const round = p => {                                                     // cuts the corners of a point list, keeping its ends
  const q = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1];
    q.push([.75 * ax + .25 * bx, .75 * ay + .25 * by], [.25 * ax + .75 * bx, .25 * ay + .75 * by]);
  }
  return [...q, p.at(-1)];
};

/** A word in the pen's handwriting, `size` pixels to the em: its strokes from the start of the baseline, and their length. */
export function script(text, size) {
  const k = size / 1000, strokes = [];
  let x = 0, len = 0;
  for (const ch of text) {
    const [adv, ss] = PEN[ch] ?? PEN["?"];
    for (const s of ss) {
      let p = [];
      for (let i = 0; i < s.length; i += 2) p.push([(x + s[i]) * k, -s[i + 1] * k]);
      p = round(round(p));
      for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      strokes.push(p);
    }
    x += adv;
  }
  return { strokes, len, width: x * k };
}

/** Strokes the first k (0..1) of a written word with its baseline starting at (x, y); returns where the pen is. */
export function trace(c, word, k, x = 0, y = 0) {
  let left = word.len * clamp(k), tip = word.strokes[0][0];
  c.beginPath();
  for (const s of word.strokes) {
    if (left <= 0) break;
    c.moveTo(x + s[0][0], y + s[0][1]);
    for (let i = 1; i < s.length && left > 0; i++) {
      const a = s[i - 1], b = s[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, f = Math.min(1, left / d);
      tip = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      c.lineTo(x + tip[0], y + tip[1]);
      left -= d;
    }
  }
  c.stroke();
  return [x + tip[0], y + tip[1]];
}

// The game worlds' typeface, 5 by 7: a character, then its seven rows.
const BITS = Object.fromEntries(`
A .###. #...# #...# ##### #...# #...# #...#
B ####. #...# #...# ####. #...# #...# ####.
C .###. #...# #.... #.... #.... #...# .###.
D ####. #...# #...# #...# #...# #...# ####.
E ##### #.... #.... ####. #.... #.... #####
F ##### #.... #.... ####. #.... #.... #....
G .###. #...# #.... #.### #...# #...# .###.
H #...# #...# #...# ##### #...# #...# #...#
I ##### ..#.. ..#.. ..#.. ..#.. ..#.. #####
J ..### ...#. ...#. ...#. ...#. #..#. .##..
K #...# #..#. #.#.. ##... #.#.. #..#. #...#
L #.... #.... #.... #.... #.... #.... #####
M #...# ##.## #.#.# #.#.# #...# #...# #...#
N #...# ##..# #.#.# #..## #...# #...# #...#
O .###. #...# #...# #...# #...# #...# .###.
P ####. #...# #...# ####. #.... #.... #....
Q .###. #...# #...# #...# #.#.# #..#. .##.#
R ####. #...# #...# ####. #.#.. #..#. #...#
S .#### #.... #.... .###. ....# ....# ####.
T ##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..
U #...# #...# #...# #...# #...# #...# .###.
V #...# #...# #...# #...# #...# .#.#. ..#..
W #...# #...# #...# #.#.# #.#.# ##.## #...#
X #...# #...# .#.#. ..#.. .#.#. #...# #...#
Y #...# #...# .#.#. ..#.. ..#.. ..#.. ..#..
Z ##### ....# ...#. ..#.. .#... #.... #####
0 .###. #...# #..## #.#.# ##..# #...# .###.
1 ..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.
2 .###. #...# ....# ...#. ..#.. .#... #####
3 ####. ....# ....# .###. ....# ....# ####.
4 ...#. ..##. .#.#. #..#. ##### ...#. ...#.
5 ##### #.... ####. ....# ....# #...# .###.
6 .###. #.... #.... ####. #...# #...# .###.
7 ##### ....# ...#. ..#.. .#... .#... .#...
8 .###. #...# #...# .###. #...# #...# .###.
9 .###. #...# #...# .#### ....# ....# .###.
' ..#.. ..#.. .#... ..... ..... ..... .....
! ..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..
? .###. #...# ....# ...#. ..#.. ..... ..#..
. ..... ..... ..... ..... ..... ..... ..#..
, ..... ..... ..... ..... ..... ..#.. .#...
- ..... ..... ..... ##### ..... ..... .....
`.trim().split("\n").map(l => { const [ch, ...rows] = l.split(" "); return [ch, rows]; }));

/** Game lettering: `text` in squares s pixels wide, in the current fill, its top left corner on (x, y);
 *  a letter takes six squares with its gap. Returns the width. */
export function pixels(c, text, x, y, s = 1) {
  [...text.toUpperCase()].forEach((ch, i) => BITS[ch]?.forEach((row, r) => {
    for (let k = 0; k < 5; k++) if (row[k] === "#") c.fillRect(x + (i * 6 + k) * s, y + r * s, s, s);
  }));
  return (text.length * 6 - 1) * s;
}

// ---------------------------------------------------------------- the spark and its jar

/** The story spark at (x, y): a white-hot heart r pixels across, a warm halo and four thin rays, never quite still. */
export function spark(c, x, y, r, T) {
  const tw = 1 + .1 * Math.sin(T * 23) + .07 * Math.sin(T * 37.7);
  c.save();
  c.globalCompositeOperation = "lighter";
  let g = c.createRadialGradient(x, y, 0, x, y, r * 9 * tw);
  g.addColorStop(0, "rgba(255,196,110,.5)"); g.addColorStop(.3, "rgba(255,160,70,.13)"); g.addColorStop(1, "rgba(255,140,50,0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 9 * tw, 0, 7); c.fill();
  c.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .3 * Math.sin(T * 1.3), len = r * (i % 2 ? 3.2 : 5) * tw;
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    g = c.createLinearGradient(x, y, ex, ey);
    g.addColorStop(0, "rgba(255,240,210,.9)"); g.addColorStop(1, "rgba(255,200,120,0)");
    c.strokeStyle = g; c.lineWidth = r * .22; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
  }
  g = c.createRadialGradient(x, y, 0, x, y, r * 1.5);
  g.addColorStop(0, "#fff"); g.addColorStop(.5, "rgba(255,236,190,.95)"); g.addColorStop(1, "rgba(255,190,100,0)");
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.5, 0, 7); c.fill();
  c.restore();
}

/** An open glass jar, w wide and h tall, standing with the middle of its base on (x, y). */
export function jar(c, x, y, w, h) {
  const l = x - w / 2, t = y - h, n = w * .36, e = w * .12;             // n: half the neck, e: the base's round corner
  const body = new Path2D();
  body.moveTo(x - n, t); body.lineTo(x - n, t + h * .1);
  body.quadraticCurveTo(l, t + h * .14, l, t + h * .3);
  body.lineTo(l, y - e); body.quadraticCurveTo(l, y, l + e, y);
  body.lineTo(l + w - e, y); body.quadraticCurveTo(l + w, y, l + w, y - e);
  body.lineTo(l + w, t + h * .3); body.quadraticCurveTo(l + w, t + h * .14, x + n, t + h * .1); body.lineTo(x + n, t);
  c.save();
  c.lineJoin = c.lineCap = "round";
  c.fillStyle = "rgba(190,225,255,.07)"; c.fill(body);
  c.strokeStyle = "rgba(225,240,255,.55)"; c.lineWidth = Math.max(2, w * .03); c.stroke(body);
  c.beginPath(); c.ellipse(x, t, n, n * .2, 0, 0, 7); c.stroke();                                   // the rim
  c.strokeStyle = "rgba(225,240,255,.3)"; c.beginPath(); c.ellipse(x, y - w * .07, w * .42, w * .06, 0, 0, Math.PI); c.stroke();   // the thick base
  c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = w * .05;                                      // the shine down its side
  c.beginPath(); c.moveTo(l + w * .14, t + h * .36); c.lineTo(l + w * .14, y - h * .22); c.stroke();
  c.strokeStyle = "rgba(255,255,255,.3)"; c.lineWidth = w * .025;
  c.beginPath(); c.moveTo(l + w * .86, t + h * .4); c.lineTo(l + w * .86, y - h * .3); c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- light, and the people in it

/** A pool of light, r pixels wide, added to what is there. */
export const wash = (c, x, y, r, colour, squash = 1) => {
  c.save(); c.translate(x, y); c.scale(1, squash); c.globalCompositeOperation = "lighter";
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, colour); g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
};

/** Someone walking past, seen from behind the light: drawn standing on y, or upside down as the pavement sees them.
 *  p: where at t0 (x0), pixels a second (v, to the left when negative), feet line (y), height (h), step (ph), and what they carry. */
export function walker(c, p, T, mirror) {
  const x = p.x0 + p.v * (T - p.t0), h = p.h;
  if (x < -320 || x > W + 320) return;
  const ph = (p.x0 - x) / (.84 * h) * 2 * Math.PI + p.ph;                       // the legs turn with the distance walked
  const leg = f => {                                                           // knee and foot, measured from the hip
    const th = .48 * Math.sin(f), bend = .12 + .85 * Math.max(0, Math.cos(f)) ** 1.5;
    const kx = -Math.sin(th) * .245 * h, ky = Math.cos(th) * .245 * h;
    return [kx, ky, kx - Math.sin(th - bend) * .245 * h, ky + Math.cos(th - bend) * .245 * h];
  };
  const a = leg(ph), b = leg(ph + Math.PI), sx = -.03 * h, sy = -.31 * h;      // (sx, sy): the shoulders
  c.save(); c.translate(x, p.y); c.scale(p.v > 0 ? -1 : 1, mirror ? -1 : 1);
  c.translate(0, -Math.max(a[3], b[3]) - .02 * h);                              // the lower foot is the one on the ground
  c.fillStyle = c.strokeStyle = "#07070d"; c.lineCap = c.lineJoin = "round";
  for (const l of [b, a]) {
    c.lineWidth = .085 * h; c.beginPath(); c.moveTo(0, 0); c.lineTo(l[0], l[1]); c.stroke();
    c.lineWidth = .06 * h; c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.lineTo(l[2] - .065 * h, l[3] + .012 * h); c.stroke();
  }
  const hem = (p.long ? .2 : .09) * h, sway = .012 * h * Math.sin(ph * 2);
  c.lineWidth = .04 * h;                                                        // the coat
  c.beginPath(); c.moveTo(sx - .075 * h, sy); c.lineTo(sx + .085 * h, sy + .01 * h); c.lineTo(.12 * h + sway, hem); c.lineTo(-.105 * h + sway * .5, hem); c.closePath(); c.fill(); c.stroke();
  const hx = sx - .012 * h, hy = sy - .1 * h;                                   // the head
  c.lineWidth = .05 * h; c.beginPath(); c.moveTo(sx, sy); c.lineTo(hx, hy); c.stroke();
  c.beginPath(); c.arc(hx, hy, (p.hood ? .068 : .058) * h, 0, 7); c.fill();
  if (p.hood) { c.beginPath(); c.ellipse(sx + .01 * h, sy - .02 * h, .085 * h, .05 * h, 0, 0, 7); c.fill(); }
  if (p.hat) { c.fillRect(hx - .052 * h, hy - .1 * h, .104 * h, .07 * h); c.lineWidth = .016 * h; c.beginPath(); c.moveTo(hx - .1 * h, hy - .035 * h); c.lineTo(hx + .085 * h, hy - .035 * h); c.stroke(); }
  let fx, fy;                                                                   // the hand in front
  c.lineWidth = .048 * h;
  if (p.umbrella || p.phone) {
    fx = sx - .13 * h; fy = sy + .09 * h;
    c.beginPath(); c.moveTo(sx, sy + .03 * h); c.lineTo(sx - .03 * h, sy + .16 * h); c.lineTo(fx, fy); c.stroke();
  } else {
    const swing = p.pocket ? .12 : -.42 * Math.sin(ph), ex = sx - Math.sin(swing) * .16 * h, ey = sy + .03 * h + Math.cos(swing) * .16 * h;
    fx = ex - Math.sin(swing + .35) * .15 * h; fy = ey + Math.cos(swing + .35) * .15 * h;
    c.beginPath(); c.moveTo(sx, sy + .03 * h); c.lineTo(ex, ey); c.lineTo(fx, fy); c.stroke();
  }
  if (p.umbrella) {
    const ux = fx + .03 * h, uy = sy - .3 * h + .006 * h * Math.sin(ph * 2), r = .3 * h;
    c.lineWidth = .012 * h; c.beginPath(); c.moveTo(fx, fy); c.lineTo(ux, uy - .17 * h); c.stroke();
    c.beginPath(); c.ellipse(ux, uy, r, .15 * h, 0, Math.PI, 2 * Math.PI);
    for (let i = 0; i < 4; i++) c.quadraticCurveTo(ux + r - (i + .5) * r / 2, uy - .035 * h, ux + r - (i + 1) * r / 2, uy);
    c.fill();
    c.strokeStyle = "rgba(150,185,230,.4)"; c.lineWidth = .006 * h;             // rain shining on it
    c.beginPath(); c.ellipse(ux, uy, r, .15 * h, 0, Math.PI * 1.08, Math.PI * 1.9); c.stroke();
  }
  if (p.bag) {
    const bx = sx + .03 * h, by = sy + .34 * h;
    c.lineWidth = .04 * h; c.beginPath(); c.moveTo(sx + .02 * h, sy + .03 * h); c.lineTo(bx, by); c.stroke();
    c.beginPath(); c.roundRect(bx - .065 * h, by, .13 * h, .13 * h, .015 * h); c.fill();
  }
  if (p.phone) {                                                                // a screen lights the one who is not looking either
    c.globalCompositeOperation = "source-atop";
    const g = c.createRadialGradient(fx, fy - .04 * h, 0, fx, fy - .04 * h, .24 * h);
    g.addColorStop(0, "rgba(150,200,255,.6)"); g.addColorStop(1, "rgba(150,200,255,0)");
    c.fillStyle = g; c.fillRect(fx - .25 * h, fy - .3 * h, .5 * h, .52 * h);
    c.globalCompositeOperation = "source-over"; c.fillStyle = "#dcedff"; c.fillRect(fx - .014 * h, fy - .06 * h, .012 * h, .065 * h);
  }
  c.restore();
}

/** The workshop cat, sitting on y with its back to us; `awake` (0..1) lights its eyes. */
export function cat(c, x, y, T, awake) {
  const hx = x - 16, hy = y - 82, f = Math.sin(T * 2.1) * .6 + Math.sin(T * 5.3) * .25;
  c.fillStyle = c.strokeStyle = "#0a0605";
  c.beginPath(); c.ellipse(x, y - 34, 30, 36, 0, 0, 7); c.ellipse(x - 6, y - 12, 34, 14, 0, 0, 7); c.fill();
  c.beginPath(); c.arc(hx, hy, 19, 0, 7); c.fill();
  c.beginPath(); c.moveTo(hx - 17, hy - 8); c.lineTo(hx - 13, hy - 31); c.lineTo(hx - 2, hy - 16); c.moveTo(hx + 3, hy - 16); c.lineTo(hx + 13, hy - 30); c.lineTo(hx + 17, hy - 7); c.fill();
  c.lineWidth = 9; c.lineCap = "round";                                        // the tail, never quite still
  c.beginPath(); c.moveTo(x + 22, y - 9); c.quadraticCurveTo(x + 58, y - 6, x + 50 + 12 * f, y - 40 - 6 * Math.abs(f)); c.stroke();
  if (awake > 0) { c.fillStyle = `rgba(255,214,130,${awake})`; c.beginPath(); c.ellipse(hx - 11, hy - 2, 3, 4, 0, 0, 7); c.ellipse(hx + 2, hy - 2, 3, 4, 0, 0, 7); c.fill(); }   // its eyes catch the spark
}

// ---------------------------------------------------------------- the flight

/** The paper plane, its nose on +x and about 120 long at s = 1, turned by a; the low sun catches its underside. */
export function plane(c, x, y, a = 0, s = 1) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  for (const [colour, ...p] of [["#fff", 70, 0, -50, -26, -30, 0], ["#eab6a6", 70, 0, -50, 22, -30, 0], ["rgba(70,40,90,.4)", 70, 0, -30, 0, -35, 4]]) {
    c.fillStyle = colour; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[2], p[3]); c.lineTo(p[4], p[5]); c.fill();
  }
  c.restore();
}

/** The night the flight climbs into: w by h of deep sky and its stars. Climbing, the stars have fallen by `fall` and smear by `streak`. */
export function night(c, w = W, h = H, fall = 0, streak = 0) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#050616"); g.addColorStop(1, "#1b1450");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 180; i++) {
    const r = rnd(i * 4 + 3, .6, 1.7), x = rnd(i * 4 + 1, 0, w), y = (rnd(i * 4 + 2, 0, h) + fall * r) % h;   // the big ones are near, and fall faster
    c.fillStyle = `rgba(255,255,255,${rnd(i * 4, .25, .9)})`;
    c.fillRect(x - r, y - streak * r, 2 * r, streak * r);
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
}

// ---------------------------------------------------------------- the lens

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const HEAD = `#version 300 es
precision highp float; out vec4 o;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 17.; a *= .5; } return s; }
`;
// The picture (S) over its floor: below the line G the floor is wet stone that mirrors R, sharp in the
// puddles and smeared toward us elsewhere, with rain rings. Bright things are pushed past white so they glow.
const FILM = HEAD + `
uniform sampler2D S, R; uniform float T, G, EYE, CAM, ZOOM, WET, RAIN, GLOW, JOINT; uniform vec3 FLOOR;
vec4 px(sampler2D t, vec2 p){ return texture(t, vec2(p.x / 1920., 1. - p.y / 1080.)); }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
vec2 rings(vec2 g){
  vec2 push = vec2(0.);
  for (int i = 0; i < 2; i++){
    vec2 q = g / (90. + 50. * float(i)) + float(i) * 7.3, c = floor(q), f = fract(q) - .5;
    f -= (vec2(h21(c), h21(c + 3.1)) - .5) * .5;
    float age = fract(T * (.7 + .3 * h21(c + 9.)) + h21(c + 5.7)), d = length(f);
    push += f / max(d, 1e-3) * exp(-pow((d - age * .45) * 26., 2.)) * (1. - age);
  }
  return push;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
  vec4 s = px(S, p);
  vec3 c = lin(s.rgb / max(s.a, 1e-3)) * s.a;
  if (G > 0. && p.y > G && s.a < .998){
    float k = (G - EYE) / (p.y - EYE);                              // 1 at the foot of the wall, smaller toward us
    vec2 g = vec2((p.x - 960.) * k / ZOOM + 960. + CAM, 1400. * k);        // where on the floor this pixel is
    float pud = smoothstep(.46, .6, fbm(g * vec2(.0035, .008)));
    vec2 tile = abs(fract(g / vec2(260., 190.)) - .5);
    float joint = JOINT * smoothstep(.485, .5, max(tile.x, tile.y));
    vec2 n = vec2(vn(g * .09), vn(g * .09 + 31.)) - .5 + (vec2(vn(g * .5), vn(g * .5 + 7.)) - .5) * .5;
    vec2 rp = p + n * mix(vec2(16., 26.), vec2(2., 4.), pud) + rings(g) * RAIN * mix(4., 14., pud);
    float smear = mix(46., 3., pud) * (.5 + (p.y - G) / 300.);
    vec3 acc = vec3(0.); float ws = 0.;
    for (int i = -5; i <= 5; i++){
      float f = float(i) / 5., w = exp(-f * f * 2.5);
      vec2 q = rp + vec2(n.x * 8. * f, f * smear); q.y = max(q.y, G + 1.);
      acc += lin(px(R, q).rgb) * w; ws += w;
    }
    float fres = mix(.95, .5, smoothstep(0., 320., p.y - G));
    vec3 ground = FLOOR * (.55 + .9 * fbm(g * .03)) * (1. - .45 * joint)
                + acc / ws * mix(.42, .92, pud) * fres * WET * (1. - .5 * joint * (1. - pud));
    c += ground * (1. - s.a);
  }
  float l = dot(c, vec3(.2126, .7152, .0722));
  o = vec4(c * (1. + GLOW * smoothstep(.35, 1., l)), 1.);
}`;
const BRIGHT = HEAD + `
uniform sampler2D A; uniform vec2 PX; uniform float TH;
void main(){ vec3 c = texture(A, gl_FragCoord.xy * PX).rgb; float l = max(c.r, max(c.g, c.b));
  o = vec4(c * max(l - TH, 0.) / max(l, 1e-4), 1.); }`;
const DOWN = HEAD + `
uniform sampler2D A; uniform vec2 PX;
void main(){ vec2 uv = gl_FragCoord.xy * PX, h = PX * .5;
  o = (texture(A, uv) * 4. + texture(A, uv - h) + texture(A, uv + h) + texture(A, uv + vec2(h.x, -h.y)) + texture(A, uv - vec2(h.x, -h.y))) / 8.; }`;
const UP = HEAD + `
uniform sampler2D A, B; uniform vec2 PX;
void main(){ vec2 uv = gl_FragCoord.xy * PX, h = PX;
  o = (texture(A, uv + vec2(-h.x * 2., 0.)) + texture(A, uv + vec2(-h.x, h.y)) * 2. + texture(A, uv + vec2(0., h.y * 2.)) + texture(A, uv + h) * 2.
     + texture(A, uv + vec2(h.x * 2., 0.)) + texture(A, uv + vec2(h.x, -h.y)) * 2. + texture(A, uv + vec2(0., -h.y * 2.)) + texture(A, uv - h) * 2.) / 12.
     + texture(B, uv); }`;
// The print: the picture (A) with its glow (B) and a wide red halo (C), colour fringes toward the corners,
// a vignette, a film-like shoulder, a tint for shadows and lights, and grain that changes 24 times a second.
const PRINT = HEAD + `
uniform sampler2D A, B, C; uniform float T, BLOOM, HALO, GRAIN, VIG, FRINGE, EXPO; uniform vec3 SHADE, LIGHT;
float gr(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / vec2(1920., 1080.), d = uv - .5;
  vec3 c = vec3(texture(A, uv - d * FRINGE).r, texture(A, uv).g, texture(A, uv + d * FRINGE).b);
  c += texture(B, uv).rgb * BLOOM / 6. + texture(C, uv).rgb * HALO * vec3(1., .32, .12) / 3.;
  c *= EXPO * mix(1., smoothstep(.95, .25, length(d * vec2(1., .8))), VIG);
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  float l = dot(c, vec3(.2126, .7152, .0722));
  c = pow(clamp(c * mix(SHADE, LIGHT, smoothstep(0., .6, l)), 0., 1.), vec3(1. / 2.2));
  vec2 f = vec2(mod(floor(T * 24.), 61.) * 13., mod(floor(T * 24.), 53.) * 7.);
  c += (gr(gl_FragCoord.xy + f) + gr(floor(gl_FragCoord.xy / 2.) + f + 9.) - 1.) * GRAIN * (1. - .5 * l);
  o = vec4(c, 1.);
}`;

const LOOK = {
  ground: 0, eye: 500, cam: 0, zoom: 1, wet: 1, rain: 1, joint: 1, floor: [.012, .014, .02],   // the floor line (0: no floor), eye height, camera travel and push-in, paving joints
  glow: 2.5, thresh: 1, bloom: .8, halo: .5, grain: .05, vig: .6, fringe: .0015, expo: 1, shade: [1, 1, 1], light: [1, 1, 1],
};

/** Puts the film's picture on the page and returns film(T, picture, mirror, now): `picture` and `mirror` are
 *  sheets (the mirror holds what the floor reflects, already upside down), `now` overrides the look for this frame. */
export function lens(look = {}) {
  const cv = document.body.appendChild(Object.assign(document.createElement("canvas"), { width: W, height: H }));
  cv.style.cssText = "display:block;width:100vw;height:100vh";
  const gl = cv.getContext("webgl2", { preserveDrawingBuffer: true, alpha: false, antialias: false });
  const half = gl.getExtension("EXT_color_buffer_float");
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const program = fs => {
    const p = gl.createProgram();
    for (const [kind, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };
  const texture = () => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const target = (w, h) => {
    const tex = texture(), fb = gl.createFramebuffer();
    gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  const send = (tex, canvas) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  };
  // ponytail: uniforms are looked up by name on every pass; cache the locations if a frame ever gets slow
  const run = (prog, to, uniforms) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, to ? to.w : W, to ? to.h : H); gl.useProgram(prog);
    let unit = 0;
    for (const [name, v] of Object.entries(uniforms)) {
      const at = gl.getUniformLocation(prog, name);
      if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(at, unit++); }
      else if (v.length === 3) gl.uniform3fv(at, v); else if (v.length === 2) gl.uniform2fv(at, v); else gl.uniform1f(at, v);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const film = program(FILM), bright = program(BRIGHT), down = program(DOWN), up = program(UP), print = program(PRINT);
  const S = texture(), R = texture(), hdr = target(W, H);
  const small = [], back = [];
  for (let i = 0, w = W, h = H; i < 6; i++) { w = Math.ceil(w / 2); h = Math.ceil(h / 2); small.push(target(w, h)); back.push(target(w, h)); }
  const px = t => [1 / t.w, 1 / t.h];

  return (T, picture, mirror, now = {}) => {
    const v = { ...LOOK, ...look, ...now };
    send(S, picture.canvas); if (mirror) send(R, mirror.canvas);
    run(film, hdr, { S, R: mirror ? R : S, T, G: mirror ? v.ground : 0, EYE: v.eye, CAM: v.cam, ZOOM: v.zoom, WET: v.wet, RAIN: v.rain, GLOW: v.glow, JOINT: v.joint, FLOOR: v.floor });
    run(bright, small[0], { A: hdr.tex, PX: px(small[0]), TH: v.thresh });
    for (let i = 1; i < 6; i++) run(down, small[i], { A: small[i - 1].tex, PX: px(small[i]) });
    let from = small[5];
    for (let i = 4; i >= 0; i--) { run(up, back[i], { A: from.tex, B: small[i].tex, PX: px(back[i]) }); from = back[i]; }
    run(print, null, { A: hdr.tex, B: back[0].tex, C: back[3].tex, T, BLOOM: v.bloom, HALO: v.halo, GRAIN: v.grain, VIG: v.vig, FRINGE: v.fringe, EXPO: v.expo, SHADE: v.shade, LIGHT: v.light });
  };
}
