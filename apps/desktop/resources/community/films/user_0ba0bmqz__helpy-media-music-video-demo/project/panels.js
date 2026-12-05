// The final chorus: every world the spark came through, side by side, one tall panel each. strip(T) draws all seven
// for one film second, so the reveal can keep the very same picture playing in its monitor.
// The typefaces (kit's type() and Teko) must be loaded before the first call.
import { L, W, H, ramp, ease, lerp, hash, rnd, sheet, script, trace, pixels, spark, wash, cat, plane } from "./kit.js";

const { sin, cos, PI, floor, round, ceil, abs, min, max } = Math;
export const PW = W / 7, GY = 700, BG = "#14151b";                 // a panel's width; the ground the spark lands on; the table the film lies on
const RA = 270, RB = 450, MID = 137, FIRST = 76.5;                 // the two baselines words stand on; a panel's middle; the beat the spark lands in the first panel
const SAY = [[0, 1, RA], [1, 2, RA], [2, 3, RA], [3, 4, RA], [2, 5, RB], [3, 6, RB], [4, 7, RB], [5, 8, RB], [6, 9, RB]];   // panel, word of the line, baseline
const CY = "#35ecff", MG = "#ff4fd8", LEAD = "52,54,66", INK = "18,18,26", FILM = "#07070a";
const edge = i => round(i * PW);
export const pop = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;      // 0 to 1, a little past it on the way
const grad = (c, y0, y1, ...stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
const ring = (x, y, r, n = 28) => Array.from({ length: n + 1 }, (_, i) => [x + r * cos(i / n * 2 * PI), y + r * sin(i / n * 2 * PI)]);
const star = (x, y, r) => Array.from({ length: 10 }, (_, j) => [x + (j % 2 ? r * .45 : r) * sin(j * PI / 5), y - (j % 2 ? r * .45 : r) * cos(j * PI / 5)]);
const poly = (c, pts) => { c.beginPath(); for (const [x, y] of pts) c.lineTo(x, y); };
/** A pencil line through the points, never ruled: gone over twice. n: which wobble. */
const pencil = (c, pts, n = 0) => {
  for (const [w, a, d] of [[3, .82, 0], [1.3, .4, 1.3]]) {
    c.strokeStyle = `rgba(${LEAD},${a})`; c.lineWidth = w;
    poly(c, pts.map(([x, y], i) => [x + d + rnd(n + i, -1.4, 1.4), y + d * .7 + rnd(n + i + .5, -1.4, 1.4)])); c.stroke();
  }
};
/** The spark where there is no dark to glow against. */
export const ember = (c, x, y, r) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r * 2.4);
  g.addColorStop(0, "#fff"); g.addColorStop(.3, "#ffd27a"); g.addColorStop(.55, "rgba(255,150,40,.85)"); g.addColorStop(1, "rgba(255,140,40,0)");
  c.fillStyle = g; c.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
};
const fit = (text, size, room = 222) => { const w = script(text, size); return w.width > room ? script(text, size * room / w.width) : w; };

// ---- the seven worlds, each 275 wide --------------------------------------------------------------------------------
const BACKS = [
  c => {                                                            // the street: plum brick, the teal shopfront, wet pavement
    c.fillStyle = grad(c, 0, GY, "#080a18", "#1a1832"); c.fillRect(0, 0, 275, GY);
    c.fillStyle = "#2a1622"; c.fillRect(0, 120, 275, GY - 120);
    c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 1.5; c.beginPath();
    for (let y = 120, r = 0; y < GY; y += 16, r++) { c.moveTo(0, y); c.lineTo(275, y); for (let x = r % 2 * 20; x < 275; x += 40) { c.moveTo(x, y); c.lineTo(x, y + 16); } }
    c.stroke();
    c.fillStyle = "#3b2233"; c.fillRect(0, 104, 275, 18);                                       // the cornice
    c.fillStyle = "#164a47"; c.fillRect(16, RA - 96, 243, 132); c.fillRect(28, 372, 219, GY - 372);      // the sign board, the shopfront
    c.strokeStyle = "#b8944e"; c.lineWidth = 2; c.strokeRect(25, RA - 87, 225, 114);
    c.fillStyle = grad(c, 388, 628, "#ffe0a0", "#f2a650"); c.fillRect(44, 388, 187, 240);       // its window, lit
    c.fillStyle = "#6b3a1c"; c.fillRect(52, 500, 78, 5);                                         // a shelf of books, and the cat
    for (let i = 0; i < 6; i++) { c.fillStyle = ["#6b3a1c", "#8a2f2a", "#2f5f5a"][i % 3]; c.fillRect(56 + i * 12, 500 - rnd(i, 28, 46), 9, rnd(i, 28, 46)); }
    c.save(); c.translate(186, 628); c.scale(.55, .55); cat(c, 0, 0, 0, 0); c.restore();
    c.fillStyle = "#164a47"; c.fillRect(135, 388, 5, 240);
    c.fillStyle = grad(c, GY, H, "#181826", "#0a0a12"); c.fillRect(0, GY, 275, H - GY);
    c.fillStyle = grad(c, GY, GY + 260, "rgba(255,190,110,.4)", "rgba(255,190,110,0)"); c.fillRect(44, GY, 187, 260);
    c.fillStyle = "rgba(255,220,170,.25)"; c.fillRect(0, GY, 275, 2);
  },
  c => {                                                            // the sketchbook: a house on a hill, pencilled
    c.fillStyle = "#ece7da"; c.fillRect(0, 0, 275, H);
    c.strokeStyle = "rgba(80,120,190,.15)"; c.lineWidth = 1; c.beginPath();
    for (let y = 30; y < H; y += 34) { c.moveTo(0, y); c.lineTo(275, y); }
    c.stroke();
    c.lineCap = c.lineJoin = "round";
    pencil(c, ring(206, 120, 38), 1);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI + .2; pencil(c, [[206 + 50 * cos(a), 120 + 50 * sin(a)], [206 + 68 * cos(a), 120 + 68 * sin(a)]], 40 + i * 3); }
    pencil(c, Array.from({ length: 24 }, (_, i) => [i * 12.5 - 6, 655 - 95 * Math.exp(-(((i * 12.5 - 126) / 85) ** 2))]), 80);
    pencil(c, [[98, 566], [98, 522], [154, 522], [154, 566]], 110); pencil(c, [[90, 524], [126, 490], [162, 524]], 120);
    pencil(c, [[118, 564], [118, 542], [132, 542], [132, 564]], 130);
    pencil(c, [[222, 628], [222, 596]], 140); pencil(c, ring(222, 578, 20, 14), 150);
    pencil(c, [[-6, GY + 1], [90, GY + 2], [180, GY], [282, GY + 1]], 170);
    for (let i = 0; i < 22; i++) pencil(c, [[i * 14 + 4, GY + 8], [i * 14 - 14, GY + 38]], 200 + i * 3);
    pencil(c, [...star(72, 850, 36), star(72, 850, 36)[0]], 300);                              // doodles in the margin
    pencil(c, Array.from({ length: 30 }, (_, i) => [196 + (5 + i * 1.5) * cos(i * .5), 905 + (5 + i * 1.5) * sin(i * .5)]), 330);
    pencil(c, Array.from({ length: 12 }, (_, i) => [40 + i * 18, 1010 + (i % 2 ? -10 : 10)]), 370);
  },
  c => {                                                            // the ink: a red sun, mountains sinking into wet paper, one stroke of water
    c.fillStyle = "#ebe2cf"; c.fillRect(0, 0, 275, H);
    c.fillStyle = "#c8281e"; c.beginPath(); c.arc(204, 126, 44, 0, 7); c.fill();
    for (const [n, y0, a] of [[1, 590, .2], [2.3, 655, .42]]) {
      c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= 275; x += 11) c.lineTo(x, y0 - 110 * abs(sin(x / 95 + n)) - 14 * sin(x / 19 + n * 3));
      c.lineTo(275, H); c.fillStyle = grad(c, y0 - 120, y0 + 50, `rgba(${INK},${a})`, `rgba(${INK},0)`); c.fill();
    }
    c.lineCap = "round";
    for (const [w, a, dy, dash] of [[14, .92, 9, []], [3, .5, -2, [40, 22, 14, 30]], [3, .45, 20, [26, 34, 60, 18]]]) {
      c.strokeStyle = `rgba(${INK},${a})`; c.lineWidth = w; c.setLineDash(dash);
      c.beginPath(); c.moveTo(-10, GY + dy); c.quadraticCurveTo(137, GY + dy - 5, 285, GY + dy + 2); c.stroke();
    }
    c.setLineDash([]); c.strokeStyle = `rgba(${INK},.3)`; c.lineWidth = 3;
    for (let i = 0; i < 5; i++) { const x = rnd(i + 60, 30, 190), y = GY + 60 + i * 42; c.beginPath(); c.moveTo(x, y); c.lineTo(x + rnd(i + 70, 30, 80), y - 2); c.stroke(); }
    c.strokeStyle = "rgba(200,40,30,.5)";                                                       // the sun, on the water
    for (let i = 0; i < 6; i++) { const w = 44 - i * 6, y = GY + 52 + i * 27; c.lineWidth = 7 - i; c.beginPath(); c.moveTo(204 - w, y); c.lineTo(204 + w, y); c.stroke(); }
  },
  c => {                                                            // the neon night: its striped sun going down behind the grid
    c.fillStyle = grad(c, 0, GY, "#0c0420", "#2a0f4a"); c.fillRect(0, 0, 275, GY);
    c.fillStyle = "#0b0318"; c.fillRect(0, GY, 275, H - GY);
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,255,255,${rnd(i, .2, .8)})`; c.fillRect(rnd(i + .3, 0, 275), rnd(i + .6, 0, 430), 2, 2); }
    c.save(); c.beginPath(); c.rect(0, 0, 275, GY); c.clip();
    c.fillStyle = grad(c, 520, 720, "#ffe14f", MG); c.beginPath(); c.arc(MID, 640, 112, 0, 7); c.fill();
    c.fillStyle = "#280e47"; for (let j = 0; j < 6; j++) c.fillRect(0, 606 + j * 17, 275, 3 + j * 1.6);
    c.restore();
  },
  c => {                                                            // the game, six pixels to the square
    const g = sheet(46, 181);
    g.fillStyle = "#5c94fc"; g.fillRect(0, 0, 46, 181);
    g.fillStyle = "#fff"; for (const [x, y] of [[5, 14], [29, 30], [3, 92]]) { g.fillRect(x + 2, y, 8, 1); g.fillRect(x, y + 1, 12, 3); g.fillRect(x + 1, y + 4, 10, 1); }
    for (let r = 0; r < 15; r++) { const hw = 3 + r * 1.1; g.fillStyle = r ? "#00a800" : "#80d010"; g.fillRect(round(13 - hw), 102 + r, round(2 * hw), 1); }
    g.fillStyle = "#00a800"; g.fillRect(34, 103, 10, 14); g.fillRect(33, 99, 12, 4);            // a pipe
    g.fillStyle = "#80d010"; g.fillRect(35, 99, 2, 18); g.fillStyle = "#005800"; g.fillRect(43, 103, 1, 14); g.fillRect(44, 99, 1, 4);
    for (const x of [10, 20, 30]) { g.fillStyle = "#b8860b"; g.fillRect(x + 1, 88, 3, 7); g.fillRect(x, 89, 5, 5); g.fillStyle = "#ffd84a"; g.fillRect(x + 1, 89, 3, 5); g.fillStyle = "#fff3a0"; g.fillRect(x + 2, 90, 1, 3); }
    for (let y = 117; y < 181; y++) for (let x = 0; x < 46; x++) {
      const r = y - 117;
      g.fillStyle = r === 0 ? "#fcbc74" : r % 8 === 0 || (x + (r >> 3) % 2 * 4) % 8 === 7 ? "#7c2800" : "#c84c0c"; g.fillRect(x, y, 1, 1);
    }
    c.imageSmoothingEnabled = false; c.drawImage(g.canvas, 0, -2, 276, 1086); c.imageSmoothingEnabled = true;
  },
  c => {                                                            // the cut paper: sun, clouds, two hills and their trees
    const cut = (colour, shape) => { for (const [fill, d] of [["rgba(70,35,10,.3)", 7], [colour, 0]]) { c.fillStyle = fill; c.save(); c.translate(d * .6, d); c.beginPath(); shape(); c.fill(); c.restore(); } };
    c.fillStyle = "#f3dfbb"; c.fillRect(0, 0, 275, H);
    cut("#f6a13a", () => c.arc(78, 150, 52, 0, 7));
    for (const [x, y] of [[190, 250], [60, 345]]) cut("#fff4dc", () => { for (const [dx, dy, r] of [[-30, 0, 22], [0, -12, 30], [32, 0, 20]]) { c.moveTo(x + dx + r, y + dy); c.arc(x + dx, y + dy, r, 0, 7); } c.rect(x - 30, y, 62, 22); });
    cut("#e8805a", () => { c.moveTo(-20, 668); c.quadraticCurveTo(110, 490, 300, 648); c.lineTo(300, H); c.lineTo(-20, H); });
    cut("#c9553f", () => { c.moveTo(-20, GY - 14); c.quadraticCurveTo(210, 600, 300, GY - 36); c.lineTo(300, H); c.lineTo(-20, H); });
    for (const [x, h] of [[44, 96], [238, 74], [208, 52]]) cut("#1c5458", () => { c.moveTo(x, GY - h); c.lineTo(x + h * .28, GY + 4); c.lineTo(x - h * .28, GY + 4); });
    cut("#2f7f78", () => c.rect(-20, GY, 320, H));
    cut("#1c5458", () => { c.moveTo(-20, GY + 150); c.quadraticCurveTo(140, GY + 96, 300, GY + 160); c.lineTo(300, H); c.lineTo(-20, H); });
  },
  c => {                                                            // the flight: sunset over a floor of cloud
    c.fillStyle = grad(c, 0, GY + 60, "#141040", "#4a3080", "#a2507f", "#f08a48", "#ffcf8a"); c.fillRect(0, 0, 275, H);
    for (let i = 0; i < 34; i++) { const y = rnd(i + .6, 0, 300); c.fillStyle = `rgba(255,255,255,${rnd(i, .3, .9) * (1 - y / 300)})`; c.fillRect(rnd(i + .3, 0, 275), y, 2, 2); }
    const g = c.createRadialGradient(196, 668, 0, 196, 668, 250);
    g.addColorStop(0, "rgba(255,240,200,.9)"); g.addColorStop(1, "rgba(255,220,160,0)"); c.fillStyle = g; c.fillRect(0, 400, 275, 300);
    ["#ffe9c8", "#f0a890", "#b8658c", "#5a3070"].forEach((colour, k) => {
      c.fillStyle = colour; c.beginPath();
      for (let i = 0; i < 7; i++) { const r = rnd(k * 9 + i + .5, 34, 58), x = i * 48 - 8 + rnd(k * 9 + i, -12, 12), y = GY + r - 5 + k * 84; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }
      c.rect(0, GY + 40 + k * 84, 275, H); c.fill();
    });
  },
];

/** What moves in a world while nothing happens in it. */
const LIVE = {
  0: (c, T) => {                                                    // rain
    c.strokeStyle = "rgba(190,205,255,.3)"; c.lineWidth = 1.5; c.beginPath();
    for (let j = 0; j < 26; j++) { const x = rnd(j, 0, 275), y = (rnd(j + .5, 0, GY) + T * rnd(j + .2, 900, 1300)) % GY; c.moveTo(x, y); c.lineTo(x - 3, y + 26); }
    c.stroke();
  },
  3: (c, T) => {                                                    // the grid, rolling in, fading toward its horizon
    c.strokeStyle = grad(c, GY, H, "rgba(255,79,216,.1)", "rgba(255,79,216,.95)"); c.lineWidth = 2; c.beginPath();
    for (let j = -7; j <= 7; j++) { c.moveTo(MID + j * 10, GY); c.lineTo(MID + j * 130, H); }
    for (let j = 0; j < 10; j++) { const y = GY + 380 * ((j + T * 2 % 1) / 10) ** 2; c.moveTo(0, y); c.lineTo(275, y); }
    c.stroke();
    c.fillStyle = CY; c.fillRect(0, GY - 1, 275, 3);
  },
};

/** One sung word, in its world's own lettering. u: seconds since it was sung. */
function word(c, { i, text, y, w }, u, T) {
  const k = ramp(u, 0, .3), p = pop(ramp(u, 0, .22)), x0 = w && MID - w.width / 2, lit = u < .3 && hash(floor(u * 30) + i) < .4 ? .3 : 1;
  c.lineCap = c.lineJoin = "round"; c.textAlign = "center";
  if (i === 0) {                                                    // the shop sign comes on
    c.font = 'italic 84px "Libre Baskerville"'; c.fillStyle = `rgba(255,214,140,${lit})`; c.fillText(text, MID, y);
    wash(c, MID, y - 28, 190, `rgba(255,190,110,${.28 * lit})`, .5);
  } else if (i === 1) {                                             // pencilled
    for (const [lw, a, d] of [[3.4, .9, 0], [1.4, .45, 1.2]]) { c.strokeStyle = `rgba(${LEAD},${a})`; c.lineWidth = lw; trace(c, w, k, x0 + d, y + d * .75); }
  } else if (i === 2) {                                             // brushed, with a slanted tip
    c.strokeStyle = `rgba(${INK},.92)`; c.lineWidth = 4.2;
    for (let j = -1.5; j < 2; j++) trace(c, w, k, x0 + j * 3, y - j * 3);
  } else if (i === 3) {                                             // a tube, flickering on
    for (const [lw, a, tint] of [[16, .25, 0], [7, 1, 0], [2.5, 1, "#fff"]]) { c.globalAlpha = a * lit; c.strokeStyle = tint || (y === RA ? CY : MG); c.lineWidth = lw; trace(c, w, 1, x0, y); }
  } else if (i === 4) {                                             // dropped in, square by square
    const top = y - 70 - 46 * (1 - p);
    c.fillStyle = "#000"; pixels(c, text, 27, top + 5, 10); c.fillStyle = "#fff"; pixels(c, text, 22, top, 10);
  } else if (i === 5) {                                             // a card, folding up
    c.translate(MID, y + 16); c.scale(1, p); c.rotate(-.05);
    c.fillStyle = "rgba(70,35,10,.3)"; c.fillRect(-76, -148, 160, 156); c.fillStyle = "#fff4dc"; c.fillRect(-80, -156, 160, 156);
    c.fillStyle = "#5a3a1a"; c.font = "150px Teko"; c.fillText(text.toUpperCase(), 0, -30);
  } else {                                                          // a banner, towed in
    c.translate(MID + 330 * (1 - ease(ramp(u, 0, .35))), y - 40); c.rotate(.04 * sin(T * 3));
    c.fillStyle = "#ffe14f"; poly(c, [[-112, -48], [112, -48], [90, 0], [112, 48], [-112, 48], [-90, 0]]); c.fill();
    c.strokeStyle = "rgba(160,120,0,.5)"; c.lineWidth = 2; c.setLineDash([8, 6]); poly(c, [[-98, -38], [98, -38]]); c.stroke(); poly(c, [[-98, 38], [98, 38]]); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#2c1e5c"; c.font = "104px Teko"; c.fillText(text.toUpperCase(), 0, 33);
  }
}

/** The spark as each world drew it, standing on (x, y). */
export function hero(c, i, x, y, T) {
  const cy = y - 30;
  c.lineCap = c.lineJoin = "round";
  if (i === 0) { wash(c, x, y + 6, 70, "rgba(255,190,110,.35)", .25); spark(c, x, cy, 11, T); }
  else if (i === 1) { ember(c, x, cy - 3, 10); pencil(c, ring(x, cy, 27), floor(T * 8)); pencil(c, [[x - 10, cy + 12], [x, cy + 17], [x + 10, cy + 12]], 9); }
  else if (i === 2) {
    c.fillStyle = "#c8281e"; c.fillRect(x - 27, y - 56, 54, 54);
    c.fillStyle = "#f4ead8"; c.fillRect(x - 15, y - 44, 30, 5); c.fillRect(x - 15, y - 19, 30, 5); c.fillRect(x - 3, y - 44, 6, 28);
  } else if (i === 3) {
    for (const [lw, a, tint] of [[14, .28, MG], [6, 1, MG], [2, 1, "#fff"]]) { c.globalAlpha = a; c.strokeStyle = tint; c.lineWidth = lw; c.beginPath(); c.roundRect(x - 28, y - 60, 56, 56, 15); c.stroke(); }
    c.globalAlpha = 1; spark(c, x, y - 32, 8, T);
  } else if (i === 4) {
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const d = abs(dx) + abs(dy); if (d > 5) continue;
      c.fillStyle = d > 4 ? "#ff8a1e" : d > 1 ? "#ffd84a" : "#fff"; c.fillRect(x - 33 + (dx + 5) * 6, y - 66 + (dy + 5) * 6, 6, 6);
    }
  } else if (i === 5) {
    c.fillStyle = "rgba(70,35,10,.3)"; poly(c, star(x + 4, cy + 3, 36)); c.fill();
    c.fillStyle = "#f6a13a"; poly(c, star(x, cy - 3, 36)); c.fill(); c.fillStyle = "#fff4dc"; poly(c, star(x, cy - 3, 15)); c.fill();
  } else { plane(c, x, y - 26, -.12, .7); spark(c, x - 8, y - 52, 7, T); }
}

// ---- "Hey!", the stamp, and the strip itself ------------------------------------------------------------------------
/** "Hey!" across all seven, each world cutting its own piece of it. */
const HEY = [
  (c, fill) => { c.fillStyle = "#ffcd78"; fill(); },
  (c, fill, stroke) => { c.fillStyle = `rgba(${LEAD},.14)`; fill(); c.strokeStyle = `rgba(${LEAD},.85)`; c.lineWidth = 5; stroke(); },
  (c, fill) => { c.fillStyle = `rgb(${INK})`; fill(); },
  (c, fill, stroke) => { for (const [w, a, tint] of [[26, .25, CY], [10, 1, CY], [3, 1, "#fff"]]) { c.globalAlpha = a; c.strokeStyle = tint; c.lineWidth = w; stroke(); } },
  (c, fill) => { c.fillStyle = "#000"; fill(12, 12); c.fillStyle = "#ffd84a"; fill(); },
  (c, fill, stroke) => { c.fillStyle = "rgba(70,35,10,.3)"; fill(7, 10); c.strokeStyle = "#fff4dc"; c.lineWidth = 14; stroke(); c.fillStyle = "#c9553f"; fill(); },
  (c, fill, stroke) => { c.fillStyle = "#1b1440"; fill(); c.strokeStyle = "#ffd9a8"; c.lineWidth = 4; stroke(); },
];

let S, BACK, WORDS, STAMPS, FONT, HB, HT, SW, ASC;
function build() {
  S = sheet(); BACK = sheet();
  BACKS.forEach((back, i) => { BACK.save(); BACK.beginPath(); BACK.rect(edge(i), 0, edge(i + 1) - edge(i), H); BACK.clip(); BACK.translate(edge(i), 0); back(BACK); BACK.restore(); });
  WORDS = SAY.map(([i, j, y]) => { const [text, at] = L[14][j]; return { i, y, at, text, w: i > 0 && i < 4 ? fit(text, 125) : null }; });
  S.font = "100px Teko";
  let m = S.measureText("HEY!");
  FONT = `${100 * 1400 / m.width}px Teko`; HB = 470 + m.actualBoundingBoxAscent * 7 / m.width * 100; HT = HB - m.actualBoundingBoxAscent * 14 / m.width * 100;
  S.font = "190px Teko"; ASC = S.measureText("H").actualBoundingBoxAscent;
  let x = 0;
  STAMPS = L[15].slice(0, 3).map(([text, at], n) => {               // "Your story, remembered": a worn rubber stamp a word
    const t = text.toUpperCase(), w = ceil(S.measureText(t).width) + 70, c = sheet(w, 196);
    c.strokeStyle = c.fillStyle = "#d8261c"; c.lineWidth = 9; c.strokeRect(10, 10, w - 20, 176);
    c.font = "190px Teko"; c.textAlign = "center"; c.fillText(t, w / 2, 98 + ASC / 2);
    c.globalCompositeOperation = "destination-out";
    for (let j = 0; j < 420; j++) { const q = n * 999 + j; c.fillStyle = `rgba(0,0,0,${rnd(q, .2, .9)})`; c.beginPath(); c.arc(rnd(q + .3, 0, w), rnd(q + .6, 0, 196), rnd(q + .9, .6, 3.2), 0, 7); c.fill(); }
    const s = { img: c.canvas, at, x, w }; x += w + 14; return s;
  });
  SW = x - 14;
}

/** Where the spark is, the beat it is on, and how lately it landed (1..0): it bounces on "Hey!", leaps to the first panel, then on by a panel a beat. */
function where(T) {
  const b = (T - FIRST) * 2, n = floor(b), f = b - n, u = ramp(f, .35, 1), land = 1 - ramp(f, 0, .3);
  if (b < -1) return [960, HT - 150 * abs(sin(PI * b)) - 5000 * max(0, 75.5 - T), n, land];
  if (b < 0) return [lerp(960, PW / 2, f), lerp(HT, GY, f * f) - 200 * sin(PI * f), n, land];
  return [(n % 7 + .5 + ease(u)) * PW, GY - 110 * sin(PI * u), n, land];
}

/** The seven worlds at film second T, 1920 by 1080; `sparked` false leaves the spark out. */
export function strip(T, sparked = true) {
  if (!S) build();
  const c = S, [x, y, n, land] = where(T), on = n < 0 ? -1 : n % 7, dim = .3 * ramp(T, FIRST, FIRST + .2);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.drawImage(BACK.canvas, 0, 0);
  for (let i = 0; i < 7; i++) {
    const x0 = edge(i), w = edge(i + 1) - x0;
    c.save(); c.beginPath(); c.rect(x0, 0, w, H); c.clip(); c.translate(x0, 0);
    if (i === on && land) { const z = 1 + .04 * land; c.drawImage(BACK.canvas, x0, 0, w, H, MID - MID * z, GY - GY * z, w * z, H * z); }   // the world it lands in jumps
    LIVE[i]?.(c, T);
    if (i !== on) { c.fillStyle = `rgba(8,6,22,${dim * (i === (on + 6) % 7 ? 1 - land : 1)})`; c.fillRect(0, 0, w, H); }             // and the others step back
    for (const wd of WORDS) if (wd.i === i && T >= wd.at) { c.save(); word(c, wd, T - wd.at, T); c.restore(); }
    if (i === on && land) { c.fillStyle = `rgba(255,255,255,${.16 * land})`; c.fillRect(0, 0, w, H); }
    const out = ramp(T, 76.22 + .025 * i, 76.44 + .025 * i);          // "Hey!" punches in, takes the spark's bounce, and drops out piece by piece
    if (out < 1) {
      const s = 1 + .25 * (1 - ease(ramp(T, 75.42, 75.62))), sq = T < 76 ? 1 : 1 - .07 * (1 - ramp(T, 76, 76.18));
      c.save(); c.translate(960 - x0, HB + 1150 * out * out); c.scale(s * 1.25, s * sq); c.font = FONT; c.textAlign = "center"; c.lineJoin = "round";
      HEY[i](c, (dx = 0, dy = 0) => c.fillText("HEY!", dx, dy), () => c.strokeText("HEY!", 0, 0));
      c.restore();
    }
    if (sparked) for (const hx of [x, x - W]) if (abs(hx - x0 - w / 2) < w / 2 + 70) {
      const q = y >= GY ? 1 - .25 * land : 1;                         // squashed as it lands
      c.save(); c.translate(hx - x0, y); c.scale(1.5 / q, 1.5 * q); hero(c, i, 0, 0, T); c.restore();
    }
    c.restore();
  }
  const fitw = min(1, 1720 / SW);
  c.translate(960, 892); c.rotate(-.07); c.scale(fitw, fitw); c.translate(-SW / 2, 0);
  for (const s of STAMPS) {
    const u = T - s.at; if (u < 0) continue;
    const z = 1 + .7 * (1 - ease(ramp(u, 0, .12)));
    c.save(); c.translate(s.x + s.w / 2, 0); c.scale(z, z); c.globalAlpha = ramp(u, 0, .06);
    c.fillStyle = "rgba(255,246,230,.9)"; c.fillRect(-s.w / 2, -98, s.w, 196); c.drawImage(s.img, -s.w / 2, -98);
    c.restore();
  }
  return c.canvas;
}

/** The strip as a length of film on (c), its picture s times life size around (960, cy); `a` brings in the film's edges and frame lines. */
export function reel(c, T, s, cy, a = 1, sparked = true) {
  const img = strip(T, sparked), x0 = 960 - 960 * s, left = -x0 / s, P = PW / 4;
  c.save(); c.translate(x0, cy - 540 * s); c.scale(s, s);
  c.globalAlpha = a;
  c.fillStyle = FILM; c.fillRect(left, -150, W / s, H + 300);
  c.fillStyle = "#0f0f14"; for (const i of [-2, -1, 7, 8]) c.fillRect(i * PW + 6, 0, PW - 12, H);       // unexposed frames either side
  c.fillStyle = BG; c.beginPath();
  for (let j = floor(left / P); j * P < left + W / s; j++) for (const y of [-106, H + 76]) c.roundRect((j + .5) * P - 20, y, 40, 30, 7);
  c.fill();
  c.fillStyle = "#e39a2c"; c.font = "34px Teko"; c.textAlign = "left";
  for (let i = -2; i < 9; i++) {
    c.fillText(i % 2 ? "SAFETY FILM" : "HELPY MEDIA 5063", i * PW + 12, -30);
    c.fillText(`${i + 12}`, i * PW + 12, H + 56); c.fillText(`${i + 12}A`, (i + .5) * PW + 12, H + 56);
  }
  c.globalAlpha = 1; c.drawImage(img, 0, 0);
  c.globalAlpha = a; c.fillStyle = FILM; for (let i = 0; i <= 7; i++) c.fillRect(edge(i) - 6, 0, 12, H);   // frame lines
  c.restore();
}

/** World i's panel, cut to fill (x, y, w, h): `up` of the cut lies above the ground the spark lands on; `tall` takes that many times the height, squashed. */
export function thumb(c, i, x, y, w, h, up = .7, tall = 1) {
  if (!S) build();
  const sh = min(H, tall * 272 * h / w), sw = sh * w / h / tall;
  c.drawImage(BACK.canvas, edge(i) + MID - sw / 2, max(0, min(H - sh, GY - up * sh)), sw, sh, x, y, w, h);
}

/** A sung line as one row of block capitals on baseline y, each word punched in as it is sung, the last one gold. */
export function line(c, T, row, y = 1024, size = 136) {
  c.font = `${size}px Teko`; c.textAlign = "center";
  const gap = size * 36 / 136, ws = row.map(([t]) => c.measureText(t.toUpperCase()).width);
  let x = 960 - (ws.reduce((a, b) => a + b) + gap * (row.length - 1)) / 2;
  row.forEach(([text, at], i) => {
    const u = T - at, z = 1 + .5 * (1 - pop(ramp(u, 0, .18)));
    if (u >= 0) {
      c.save(); c.translate(x + ws[i] / 2, y); c.scale(z, z); c.globalAlpha = ramp(u, 0, .05);
      c.fillStyle = "#000"; c.fillText(text.toUpperCase(), 4, 5); c.fillStyle = i === row.length - 1 ? "#ffd84a" : "#fff4dc"; c.fillText(text.toUpperCase(), 0, 0);
      c.restore();
    }
    x += ws[i] + gap;
  });
}
