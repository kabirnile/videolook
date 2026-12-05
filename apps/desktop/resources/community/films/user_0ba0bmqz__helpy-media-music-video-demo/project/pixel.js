// The pixel world: a side-scroller 320 squares by 180. game(T) draws its whole screen for one film second,
// so the paper world can cut the very same picture in two.
import { L, clamp, ramp, lerp, rnd, sheet, pixels } from "./kit.js";

const { floor, round, sin, cos, abs, sqrt, max, PI } = Math;
export const GW = 320, GH = 180;
const [, START, YOURE, BRAVER, THAN, YOU, KNEW] = L[8], [EVERY, LEVEL, UP, LOOKS, GOOD, ON, YOU2] = L[9];
const GO = START[1], RUN = 49, SPEED = 56, FLOOR = 150, HX = 96, HY = FLOOR - 8, HOP = 22;
const CRATES = [1, 2, 4, 5, 7, 9, 10, 12, 14, 15, 17, 19];                              // the hops that clear a crate
const GOLD = "#ffd84a", NIGHT = "#0a0a14";
const INK = { o: "#ff8a1e", y: GOLD, w: "#fff", r: "#e0261c", R: "#9a1410", e: "#b8860b", h: "#fff3a0" };
const WHITE = { o: "#fff", y: "#fff", w: "#fff" };

const rows = s => s.trim().split("\n");
const SPARK = rows(`
.....o.....
....oyo....
...oyyyo...
..oyywyyo..
.oyywwwyyo.
oyywwwwwyyo
.oyywwwyyo.
..oyywyyo..
...oyyyo...
....oyo....
.....o.....`);
const CAPE = [`
.........rrrr
......rrrrrrr
...rrrrrrrrrr
.rrrrrrrrrrrR
rrrrrrrrrrRR.
rrrrrrrRRR...
.rrRRRR......`, `
..........rrr
.......rrrrrr
....rrrrrrrrr
..rrrrrrrrrrr
rrrrrrrrrrrrR
rrrrrrrrrRRR.
.rrrRRRRR....
..RR.........`].map(rows);
const COIN = [`
.eee.
eyyye
eyhye
eyhye
eyhye
eyyye
.eee.`, `
.e.
eye
ehe
ehe
ehe
eye
.e.`, `
e
y
y
y
y
y
e`].map(rows);
const HEART = rows(`
.rr.rr.
rhrrrrr
rrrrrrr
.rrrrr.
..rrr..
...r...`);

/** A sprite, one square per letter, its top left corner on (x, y). */
function stamp(c, sprite, x, y, ink = INK) {
  sprite.forEach((row, r) => { for (let k = 0; k < row.length; k++) if (ink[row[k]]) { c.fillStyle = ink[row[k]]; c.fillRect(x + k, y + r, 1, 1); } });
}
const disc = (c, x, y, r) => { for (let dy = -r; dy <= r; dy++) { const h = round(sqrt(r * r + r - dy * dy)); c.fillRect(x - h, y + dy, 2 * h + 1, 1); } };
/** Game lettering with a drop shadow. */
function say(c, text, x, y, s, ink, shade = "#000") {
  const o = max(1, s >> 1);
  c.fillStyle = shade; pixels(c, text, x + o, y + o, s);
  c.fillStyle = ink; pixels(c, text, x, y, s);
}
/** A ring of little stars flying out from (x, y); u runs 0..1. */
function burst(c, x, y, u, n, reach) {
  if (u <= 0 || u >= 1) return;
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI + .3, r = reach * (1 - (1 - u) ** 2), sx = round(x + cos(a) * r), sy = round(y + sin(a) * r * .8);
    c.fillStyle = i % 2 ? "#fff" : GOLD;
    c.fillRect(sx - 1, sy, 3, 1); c.fillRect(sx, sy - 1, 1, 3);
  }
}

/** How far the world has scrolled: still until the button is hit, at full speed from the first landing. */
const run = T => SPEED * (.37 * ramp(T, GO, RUN) ** 2 + max(0, T - RUN));
/** Where the spark is: it drops onto the start button, jumps down to the ground, then hops once a beat. */
function hero(T) {
  if (T < GO) return [160, lerp(-8, 73, ramp(T, 48, GO) ** 2)];
  if (T < RUN) { const u = ramp(T, GO, RUN); return [lerp(160, HX, u), lerp(73, HY, u) - 104 * u * (1 - u)]; }
  return [HX, HY - HOP * abs(sin((T - RUN) * 2 * PI))];
}

let G, SKY, HILLS, SOIL, PROPS;
function build() {
  G = sheet(GW, GH);
  SKY = sheet(GW, GH);
  ["#3466d6", "#4a80e6", "#69a0f6", "#93c2ff"].forEach((band, i) => {
    const y = [0, 58, 92, 122][i];
    SKY.fillStyle = band; SKY.fillRect(0, y, GW, GH);
    if (i) for (let x = 0; x < GW; x += 2) { SKY.fillRect(x, y - 1, 1, 1); if (x % 4 === 0) SKY.fillRect(x + 1, y - 2, 1, 1); }   // each band dithers into the one above
  });
  SKY.fillStyle = "#f2cf3a"; disc(SKY, 276, 44, 9);
  SKY.fillStyle = "#f8e690"; disc(SKY, 275, 43, 5);

  HILLS = [["#2c8f5a", "#1c6a40", 120, 11, 3, .12], ["#48c46c", "#2f9a50", 134, 7, 5, .3]].map(([body, edge, base, amp, waves, slide], n) => {
    const c = sheet(640, GH);                                           // 640 wide, and the waves fit it a whole number of times
    for (let x = 0; x < 640; x++) {
      const a = x * 2 * PI / 640, y = round(base - amp * (sin(a * waves + n * 2) + .5 * sin(a * waves * 2 + 1 + n)));
      c.fillStyle = body; c.fillRect(x, y, 1, GH - y);
      c.fillStyle = edge; c.fillRect(x, y, 1, 1);
      if (rnd(x + n * 700) < .06) c.fillRect(x, y + 4 + floor(rnd(x * 3 + n, 0, 12)), 2, 1);
    }
    return [c, slide];
  });

  SOIL = sheet(GW + 16, GH - FLOOR);                                    // the ground repeats every 16 squares
  SOIL.fillStyle = "#a8642e"; SOIL.fillRect(0, 0, GW + 16, 30);
  SOIL.fillStyle = "#6fe07a"; SOIL.fillRect(0, 0, GW + 16, 2);
  SOIL.fillStyle = "#3aa04a"; SOIL.fillRect(0, 2, GW + 16, 1);
  for (let x = 0; x < GW + 16; x++) {
    SOIL.fillStyle = "#3aa04a"; if (x % 4 === 1) SOIL.fillRect(x, 3, 1, 1);
    SOIL.fillStyle = "#7a431c"; if (x % 8 === 1) SOIL.fillRect(x, 8, 1, 2); if (x % 8 === 5) SOIL.fillRect(x, 16, 1, 2); if (x % 8 === 3) SOIL.fillRect(x, 24, 1, 2);
    SOIL.fillStyle = "#c8843e"; if (x % 16 === 7) SOIL.fillRect(x, 12, 2, 1); if (x % 16 === 12) SOIL.fillRect(x, 20, 2, 1);
  }

  PROPS = Array.from({ length: 26 }, (_, i) => [30 + i * 32 + floor(rnd(i + 200, 0, 16)), floor(rnd(i + 300, 0, 3)), i]);
}

function prop(c, x, kind, i) {
  if (kind === 0) {                                                     // a bush
    c.fillStyle = "#2f9a50"; c.fillRect(x + 2, FLOOR - 5, 6, 1); c.fillRect(x + 1, FLOOR - 4, 8, 1); c.fillRect(x, FLOOR - 3, 10, 3);
    c.fillStyle = "#6fe07a"; c.fillRect(x + 3, FLOOR - 4, 1, 1); c.fillRect(x + 6, FLOOR - 2, 1, 1);
  } else if (kind === 1) {                                              // a flower
    c.fillStyle = "#2f9a50"; c.fillRect(x, FLOOR - 3, 1, 3);
    c.fillStyle = ["#fff", "#ff8ab8", GOLD][i % 3]; c.fillRect(x - 1, FLOOR - 5, 3, 1); c.fillRect(x, FLOOR - 6, 1, 3);
    c.fillStyle = "#ff8a1e"; c.fillRect(x, FLOOR - 5, 1, 1);
  } else {                                                              // a tree
    c.fillStyle = "#7a431c"; c.fillRect(x + 5, FLOOR - 9, 2, 9);
    c.fillStyle = "#2c8f5a"; disc(c, x + 6, FLOOR - 14, 6);
    c.fillStyle = "#48c46c"; disc(c, x + 4, FLOOR - 16, 2);
  }
}

function button(c, T) {
  const down = T >= GO && T < GO + .19 ? 2 : 0, lit = T >= GO;
  c.fillStyle = "#000"; c.fillRect(113, 83, 100, 28);
  c.fillStyle = "#fff"; c.fillRect(110, 80 + down, 100, 28);
  c.fillStyle = lit && T < GO + .07 ? "#fff" : lit ? "#ff3b30" : "#c41f16"; c.fillRect(112, 82 + down, 96, 24);
  c.fillStyle = "#ff8a7a"; c.fillRect(112, 82 + down, 96, 2);
  c.fillStyle = "#8a120c"; c.fillRect(112, 104 + down, 96, 2);
  if (lit && T < GO + .07) { c.fillStyle = "#c41f16"; pixels(c, START[0], 131, 87 + down, 2); }
  else if (lit) say(c, START[0], 131, 87 + down, 2, "#fff", "#8a120c");      // the word lights when it is sung
  else { c.fillStyle = "#9c160f"; pixels(c, START[0], 131, 87, 2); }
}

/** The game's screen at film second T: a sheet GW by GH. */
export function game(T) {
  if (!G) build();
  const c = G, far = run(T), d = floor(far), [hx, hy] = hero(T).map(round), step = floor(T * 8);
  c.drawImage(SKY.canvas, 0, 0);
  for (let i = 0; i < 5; i++) {                                         // clouds
    const x = floor(((rnd(i + 11, 0, 380) - (T - 48) * (4 + 3 * i) - far * .06) % 380 + 380) % 380) - 30, y = [30, 52, 40, 70, 60][i];
    c.fillStyle = "#b9cdf0"; c.fillRect(x + 2, y + 5, 20, 2);
    c.fillStyle = "#eef4ff"; c.fillRect(x, y, 24, 5); c.fillRect(x + 4, y - 3, 10, 3); c.fillRect(x + 12, y - 2, 8, 2);
  }
  for (const [hills, slide] of HILLS) { const x = -(floor(far * slide) % 640); c.drawImage(hills.canvas, x, 0); c.drawImage(hills.canvas, x + 640, 0); }
  for (const [wx, kind, i] of PROPS) if (wx - d > -16 && wx - d < GW) prop(c, wx - d, kind, i);
  c.drawImage(SOIL.canvas, -(d % 16), FLOOR);

  for (let k = 0; k < 21; k++) {                                        // a coin at the top of every hop
    const at = RUN + .25 + k / 2, x = round(HX + run(at)) - d, u = (T - at) / .45;
    if (x < -10 || x > GW + 10) continue;
    if (CRATES.includes(k)) {
      c.fillStyle = "#7a431c"; c.fillRect(x - 4, FLOOR - 8, 8, 8);
      c.fillStyle = "#c88a3a"; c.fillRect(x - 3, FLOOR - 7, 6, 6);
      c.fillStyle = "#7a431c"; c.fillRect(x - 3, FLOOR - 5, 6, 1); c.fillStyle = "#e8b060"; c.fillRect(x - 3, FLOOR - 7, 6, 1);
    }
    if (u < 0) { const coin = COIN[[0, 1, 2, 1][(step + k) % 4]]; stamp(c, coin, x - (coin[0].length >> 1), HY - HOP - 3); }
    else if (u < 1) {
      say(c, "100", x - 8, HY - HOP - 10 - round(10 * u), 1, "#fff", "#1c3a8a");
      if (u < .35) { const r = round(3 + u * 14); c.fillStyle = "#fff3a0"; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) c.fillRect(x + a, HY - HOP + b, 1, 1); }
    }
  }

  if (T < GO) {                                                         // the game waits, dimmed, for its button
    c.fillStyle = "rgba(10,8,40,.55)"; c.fillRect(0, 0, GW, GH);
    say(c, L[8][0][0], 131, 60, 2, "#fff", "#ff4fd8");
  }
  if (T < GO + .7 && (T < GO + .34 || floor(T * 16) % 2)) button(c, T);
  burst(c, 160, 94, (T - GO) / .35, 10, 80);

  if (T >= LOOKS[1]) stamp(c, CAPE[step % 2], hx - 15, hy - 4);         // the cape arrives on "looks"
  const flash = floor(T * 16) % 2 && T >= LEVEL[1] && T < LEVEL[1] + .5 || T >= LOOKS[1] && T < LOOKS[1] + .1;
  stamp(c, SPARK, hx - 5, hy - 5, flash ? WHITE : INK);
  c.fillStyle = "#2a1a4a"; c.fillRect(hx - 2, hy + 6 + step % 2, 2, 1); c.fillRect(hx + 1, hy + 7 - step % 2, 2, 1);   // its feet
  if (step % 2) { c.fillStyle = "#fff"; c.fillRect(hx - 8, hy, 1, 1); c.fillRect(hx + 8, hy, 1, 1); c.fillRect(hx, hy - 8, 1, 1); }
  else { c.fillStyle = GOLD; c.fillRect(hx - 6, hy - 6, 1, 1); c.fillRect(hx + 6, hy - 6, 1, 1); c.fillRect(hx + 6, hy + 6, 1, 1); }
  const land = (T - RUN) % .5;
  if (T >= RUN && land < .15) {                                         // dust where it lands
    const o = round(4 + land * 40), y = FLOOR - 2 - round(land * 20);
    c.fillStyle = "#f0e4c0"; c.fillRect(hx - o - 1, y, 2, 1); c.fillRect(hx + o, y, 2, 1);
  }
  burst(c, hx - 6, hy, (T - LOOKS[1]) / .3, 6, 16);

  const box = ramp(T, GO + .34, GO + .44) - ramp(T, KNEW[1] + .34, KNEW[1] + .49);   // the dialogue box
  if (box > 0) {
    const w = round(98 * box) * 2, h = round(22 * box) * 2;
    c.fillStyle = "#fff"; c.fillRect(160 - w / 2, 48 - h / 2, w, h);
    c.fillStyle = NIGHT; c.fillRect(162 - w / 2, 50 - h / 2, w - 4, h - 4);
    if (box === 1) {
      [[YOURE, BRAVER], [THAN, YOU, KNEW]].forEach((line, r) => {
        let x = 83;
        for (const [word, at] of line) {                                // each word is typed as it is sung
          if (T >= at) { c.fillStyle = T < at + .25 ? GOLD : "#fff"; pixels(c, word.slice(0, floor((T - at) / .03) + 1), x, 32 + r * 18, 2); }
          x += (word.length + 1) * 12;
        }
      });
      if (T > KNEW[1] + .15 && floor(T * 4) % 2) { c.fillStyle = "#fff"; c.fillRect(246, 62, 5, 1); c.fillRect(247, 63, 3, 1); c.fillRect(248, 64, 1, 1); }
    }
  }

  const out = ramp(T, LOOKS[1] + .46, LOOKS[1] + .66), x0 = round(GW * out), x1 = round(GW * ramp(T, EVERY[1] - .09, EVERY[1]));
  if (x1 > x0) {                                                        // the banner
    c.save(); c.beginPath(); c.rect(x0, 36, x1 - x0, 64); c.clip();
    c.fillStyle = "rgba(6,6,16,.82)"; c.fillRect(0, 36, GW, 64);
    c.fillStyle = GOLD; c.fillRect(0, 38, GW, 1); c.fillRect(0, 97, GW, 1);
    const shine = [GOLD, "#fff3a0", "#ff9d2a"][step % 3];
    for (const [[word, at], x, y, s, ink] of [[EVERY, 131, 44, 2, GOLD], [LEVEL, 66, 64, 4, shine], [UP, 210, 64, 4, shine]])
      if (T >= at) say(c, word, x, y, s, T < at + .1 ? "#fff" : ink, "#7a2c04");
    c.restore();
  }
  burst(c, hx, hy, (T - LEVEL[1]) / .7, 12, 70);
  burst(c, hx, hy, (T - UP[1]) / .5, 8, 40);

  c.fillStyle = NIGHT; c.fillRect(0, 0, GW, 20);                        // the score bar
  c.fillStyle = "#3a3a66"; c.fillRect(0, 20, GW, 1);
  const score = 100 * clamp(floor((T - RUN - .25) * 2) + 1, 0, 14) + (T >= LEVEL[1] ? 1000 : 0);
  c.fillStyle = "#fff"; pixels(c, String(score).padStart(6, "0"), 6, 7);
  for (let i = 0; i < 3; i++) stamp(c, HEART, 290 + i * 8, 7);
  for (const [[word, at], n] of [[LOOKS, 0], [GOOD, 6], [ON, 11], [YOU2, 14]])
    if (T >= at) { c.fillStyle = T < at + .2 ? GOLD : "#fff"; pixels(c, word, 59 + n * 12, 3, 2); }
  return c;
}
