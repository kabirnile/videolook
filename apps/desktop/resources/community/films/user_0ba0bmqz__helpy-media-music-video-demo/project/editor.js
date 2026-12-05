// 1:24 · The reveal and the end card. The camera pulls back from the chorus's film: it was playing in the monitor of a
// video editor. Every world is a clip on the timeline, the lyrics are caption clips, the song is the waveform under them,
// and the spark jumps out of the picture to be the playhead. "Every frame in line" snaps the clips straight, "HELPY" cuts
// the monitor to the logo, and "Think. Create. Amplify." leaves three markers. Then the camera goes back in, and the
// spark leaves the timeline to be the logo's centre dot. edit(T) draws film second T; both pages show it.
import { L, W, H, ramp, ease, lerp, hash, rnd, sheet, type, spark } from "./kit.js";
import { SHOTS, END } from "./draft.js";
import { PW, GY, BG, pop, reel, line, ember, thumb } from "./panels.js";

const { sin, cos, PI, floor, round, ceil, min } = Math;
const MON = { x: 432, y: 24, w: 1056 }, MS = MON.w / W;            // the monitor in the editor, and how small the film is in it
const X0 = 60, PPS = 1800 / END, TOP = 676;                         // the timeline: where second 0 is, pixels a second, the ruler's top
const OUT = 84.175, HEAD = 84.5, LOGO = L[17][0][1], AWAY = 93, HOME = 93.95;   // the spark leaves the film, lands on the playhead; "HELPY"; it leaves the timeline, lands in the logo
const LW = 1100, LS = LW / 2000, LH = 663 * LS, LX = 960 - LW / 2, LY = 400 - LH / 2;   // the logo on its card
const DOT = [LX + 287.5 * LS, LY + 331.5 * LS, 31 * LS];           // the logo's centre dot, as measured in the file
const ui = ([x, y, r]) => [MON.x + x * MS, MON.y + y * MS, r * MS];          // from the monitor's picture to the editor
const FROM = ui([960 + (1.5 * PW - 960) * .62, 470 + (GY - 48 - 540) * .62, 15 * .62]);   // the spark in the film as it leaves: the sketch's panel
const WORLD = { real: 0, sketch: 1, ink: 2, neon: 3, pixel: 4, paper: 5, flight: 6 };
const DIM = "#8a8fa3", PALE = "#c8ccda", GOLD = "#ffd84a", WARM = "#ffcd78", WELL = "#14151b", RULE = "#2c2e39";
// the song's loudness, 300 steps from start to end (measured from assets/helpy-song.wav)
const WAVE = "020711151618181623242426302632383134292938382115345932282023205226444013095125245019165031104138515753303120283747475335283251332349282053413958585862606255514551605349505353596566626361646665744930858479828277816665766870687265636863637374258166757464362727315335495431454541413545363157403444444660532631343651424354253546433745412835413140394730625138413422525356624138624847565143514741636570637471636761506064606151476565676969667174778274707674554955515579737874342994817977858070696881706469717171708387827669838574998381877766847979807679877682666661727570488871555042291613100806050403030000".match(/../g).map(v => v / 99);

const img = Object.assign(new Image(), { src: "assets/helpy-logo-white.png" });
/** The typefaces and the logo: a page waits for this before its first frame. */
export const ready = Promise.all([type(), new FontFace("Teko", "url(assets/fonts/Teko-Bold.ttf)").load().then(f => document.fonts.add(f)), img.decode()]);

const S = sheet(), M = sheet();                                     // the frame; the monitor's picture
let WHITE, TINT;                                                    // the logo, and the logo with its mark in the brand's colours

function build() {
  const made = tint => {
    const c = sheet(LW, ceil(LH)); c.drawImage(img, 0, 0, LW, LH);
    if (tint) {
      const g = c.createLinearGradient(0, 0, 575 * LS, LH); g.addColorStop(0, "#0a7bff"); g.addColorStop(1, "#8a00ff");
      c.globalCompositeOperation = "source-atop"; c.fillStyle = g; c.fillRect(0, 0, 680 * LS, LH);
    }
    c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(DOT[0] - LX, DOT[1] - LY, DOT[2] + 3, 0, 7); c.fill();   // the centre dot is the spark's to be
    return c;
  };
  WHITE = made(); TINT = made(true);
  S.imageSmoothingQuality = "high";
}

const pad = n => String(n).padStart(2, "0");
const tc = t => `${floor(t / 60)}:${pad(floor(t % 60))}:${pad(floor(t * 30 + .001) % 30)}`;       // minutes, seconds, frames
const text = (c, s, x, y, size = 20, colour = DIM, align = "left") => { c.font = `${size}px Teko`; c.textAlign = align; c.fillStyle = colour; c.fillText(s, x, y); };
const panel = (c, x, y, w, h) => { c.fillStyle = "#191a21"; c.strokeStyle = RULE; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill(); c.stroke(); };
const pin = (c, x, y, s = 1) => { c.fillStyle = GOLD; c.beginPath(); c.moveTo(x - 5 * s, y); c.lineTo(x + 5 * s, y); c.lineTo(x + 5 * s, y + 10 * s); c.lineTo(x, y + 16 * s); c.lineTo(x - 5 * s, y + 10 * s); c.fill(); };
const fly = (a, b, u, up) => { const e = ease(u); return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - up * sin(PI * u), lerp(a[2], b[2], e)]; };
const head = T => [X0 + T * PPS, TOP - 6, 9];                       // on top of the playhead
/** The spark once it is out of the film, in the editor's own coordinates: x, y, size. */
const out = T => T < HEAD ? fly(FROM, head(T), ramp(T, OUT, HEAD), 70) : T < AWAY ? head(T) : fly(head(AWAY), ui(DOT), ramp(T, AWAY, HOME), 150);

/** Clip n's picture, in (x, y, w, h). */
function pic(c, n, x, y, w, h) {
  const [name, , look] = SHOTS[n];
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y);
  if (name === "00-hook") {                                         // the jar in the dark
    c.fillStyle = "#09080f"; c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h * .6, 0, w / 2, h * .6, h * .62); g.addColorStop(0, "#fff1d0"); g.addColorStop(.12, "rgba(255,190,110,.9)"); g.addColorStop(1, "rgba(255,150,60,0)");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  } else if (name === "09-riser") {                                 // the night, pulled long, into white
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#070a1c"); g.addColorStop(.55, "#2a2c66"); g.addColorStop(1, "#fff");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255,225,180,.6)"; for (let j = 0; j < 7; j++) c.fillRect(rnd(n + j, 0, w), rnd(n + j + .5, 0, h * .6), 1.5, h * .4);
  } else if (name === "10-chorus") for (let i = 0; i < 7; i++) thumb(c, i, i * w / 7, 0, w / 7 + .5, h);
  else if (name === "11-reveal") {                                  // this very editor
    c.fillStyle = "#0c0d11"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#23252f"; c.fillRect(w * .05, h * .08, w * .18, h * .5); c.fillRect(w * .77, h * .08, w * .18, h * .5); c.fillRect(w * .05, h * .64, w * .9, h * .3);
    thumb(c, 6, w * .27, h * .08, w * .46, h * .5);
    [["#c9a227", .68, .04], ["#4a56c8", .74, .09], ["#2f9c62", .85, .06]].forEach(([colour, at, tall]) => { c.fillStyle = colour; c.fillRect(w * .08, h * at, w * .84, h * tall); });
    c.fillStyle = WARM; c.fillRect(w * .7, h * .64, 1.5, h * .3);
  } else if (name === "12-end") {                                   // the mark, the spark in the middle of it
    c.fillStyle = "#0b0b14"; c.fillRect(0, 0, w, h);
    const r = min(w, h) * .3, g = c.createLinearGradient(w / 2 - r, h / 2 - r, w / 2 + r, h / 2 + r); g.addColorStop(0, "#0a7bff"); g.addColorStop(1, "#8a00ff");
    c.strokeStyle = g; c.lineWidth = r * .2; c.beginPath(); for (let j = 0; j < 6; j++) c.lineTo(w / 2 + r * sin(j * PI / 3), h / 2 - r * cos(j * PI / 3)); c.closePath(); c.stroke();
    c.fillStyle = WARM; c.beginPath(); c.arc(w / 2, h / 2, r * .25, 0, 7); c.fill();
  } else if (look === "flight") thumb(c, 6, 0, 0, w, h, .8, 4);          // a sky is all height: the whole of it, squashed
  else thumb(c, WORLD[look], 0, 0, w, h);
  c.restore();
}

/** What the monitor shows: the chorus's film still running, then on "HELPY" the logo's card. */
function screen(T) {
  const c = M, u = T - LOGO;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  if (u < 0) {
    c.fillStyle = BG; c.fillRect(0, 0, W, H);
    reel(c, T, .62, 470, 1, T < OUT);
    return line(c, T, T < L[16][0][1] ? L[15].slice(3) : T < L[16][2][1] ? L[16].slice(0, 2) : L[16].slice(2));
  }
  c.fillStyle = "#0b0b14"; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(960, 420, 0, 960, 420, 1000); g.addColorStop(0, "rgba(70,50,220,.34)"); g.addColorStop(1, "rgba(70,50,220,0)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const z = 1 + .25 * (1 - pop(ramp(u, 0, .22))), grow = ease(ramp(T, HOME, HOME + .7)), ring = ramp(T, HOME, HOME + .6);
  c.save(); c.translate(960, 400); c.scale(z, z); c.translate(-960, -400); c.globalAlpha = ramp(u, 0, .06);
  if (grow < 1) c.drawImage(WHITE.canvas, LX, LY);
  if (grow) {                                                       // the spark is home: the brand's colours spread from it
    if (grow < 1) { c.beginPath(); c.arc(DOT[0], DOT[1], 240 * grow, 0, 7); c.clip(); }
    c.drawImage(TINT.canvas, LX, LY);
  }
  c.restore();
  if (T >= HOME && ring < 1) { c.strokeStyle = `rgba(255,214,140,${.8 * (1 - ring)})`; c.lineWidth = 1 + 6 * (1 - ring); c.beginPath(); c.arc(DOT[0], DOT[1], DOT[2] + 280 * ease(ring), 0, 7); c.stroke(); }
  line(c, T, L[17].slice(1), 770, 124);
  c.globalAlpha = .85 * ramp(T, 94.3, 94.8); c.letterSpacing = "6px"; text(c, "helpymedia.com", 960, 884, 58, PALE, "center"); c.letterSpacing = "0px";
  c.globalAlpha = .5 * (1 - ramp(u, 0, .16)); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.globalAlpha = 1;      // the cut
}

/** The editor around the monitor. */
function chrome(c, T) {
  const px = X0 + T * PPS, lit = T >= HEAD && T < AWAY;

  panel(c, 24, 16, 384, 640);                                       // the bin: every world, and the song
  text(c, "MEDIA", 40, 48, 24, PALE); text(c, "9 ITEMS", 392, 48, 20, DIM, "right");
  [0, 1, 2, 3, 4, 6, 7, 8].forEach((n, j) => {
    const x = 40 + j % 2 * 184, y = 64 + floor(j / 2) * 132, [name, at] = SHOTS[n];
    pic(c, n, x, y, 168, 94); c.strokeStyle = "#33364a"; c.lineWidth = 1; c.strokeRect(x, y, 168, 94);
    text(c, name.replace("-", " ").toUpperCase(), x, y + 118); text(c, `0:${pad(round(SHOTS[n + 1][1] - at))}`, x + 168, y + 118, 20, "#5d6173", "right");
  });
  c.fillStyle = WELL; c.beginPath(); c.roundRect(40, 596, 352, 44, 6); c.fill();
  c.fillStyle = "#3fd07f"; for (let j = 0; j < 7; j++) { const v = 5 + 24 * WAVE[130 + j * 9]; c.fillRect(52 + j * 5, 618 - v / 2, 3, v); }
  text(c, "HELPY-SONG.WAV", 98, 626); text(c, "1:36", 380, 626, 20, "#5d6173", "right");

  panel(c, 424, 16, 1072, 640);                                     // the monitor's frame and its transport
  c.fillStyle = RULE; c.fillRect(MON.x, 618, MON.w, 3); c.fillStyle = WARM; c.fillRect(MON.x, 618, MON.w * T / END, 3);
  text(c, "PROGRAM", 444, 645); text(c, tc(END), 1476, 645, 20, DIM, "right");
  c.fillStyle = PALE; c.fillRect(953, 628, 5, 18); c.fillRect(962, 628, 5, 18);
  for (const d of [-1, 1]) { c.beginPath(); c.moveTo(960 + d * 30, 628); c.lineTo(960 + d * 44, 637); c.lineTo(960 + d * 30, 646); c.fill(); c.fillRect(960 + d * 46 - 1.5, 628, 3, 18); }

  panel(c, 1512, 16, 384, 640);                                     // markers, the sequence, the meters, the clock
  text(c, "MARKERS", 1528, 48, 24, PALE);
  L[17].slice(1).forEach(([word, at], i) => {
    const y = 64 + i * 44, u = T - at;
    c.fillStyle = WELL; c.beginPath(); c.roundRect(1528, y, 352, 36, 6); c.fill();
    if (u < 0) return;
    const dx = 40 * (1 - pop(ramp(u, 0, .25)));
    c.globalAlpha = ramp(u, 0, .08); pin(c, 1548 + dx, y + 10); text(c, tc(at), 1568 + dx, y + 27, 24, GOLD); text(c, word.toUpperCase(), 1866, y + 28, 26, "#fff4dc", "right"); c.globalAlpha = 1;
  });
  c.fillStyle = RULE; for (const y of [208, 384, 500]) c.fillRect(1528, y, 352, 1.5);
  text(c, "SEQUENCE", 1528, 244, 24, PALE);
  [["FORMAT", "1920 × 1080"], ["RATE", "30 FPS"], ["TEMPO", "120 BPM"], ["LENGTH", tc(END)]].forEach(([key, value], i) => { text(c, key, 1528, 276 + i * 30); text(c, value, 1880, 276 + i * 30, 20, PALE, "right"); });
  text(c, "MASTER", 1528, 420, 24, PALE);
  for (let ch = 0; ch < 2; ch++) {
    const level = WAVE[min(299, floor(T / END * 300))] * (.82 + .18 * hash(floor(T * 30) + ch * 7.3)), y = 436 + ch * 26;
    text(c, "LR"[ch], 1528, y + 16);
    for (let j = 0; j < 30; j++) { c.fillStyle = j / 30 >= level ? "#23252f" : j < 21 ? "#3fd07f" : j < 27 ? GOLD : "#ff5a4a"; c.fillRect(1550 + j * 11, y, 8.5, 18); }
  }
  text(c, "TIMECODE", 1528, 536, 24, PALE);
  [...tc(T)].forEach((ch, i) => text(c, ch, 1552 + i * 50, 632, 104, WARM, "center"));      // each figure in its own place, so the clock does not shiver

  panel(c, 24, 668, 1872, 398);                                     // the timeline
  c.fillStyle = WELL; c.fillRect(X0, TOP, 1800, 28);
  c.fillStyle = "#5d6173"; for (let s = 0; s <= 96; s++) c.fillRect(X0 + s * PPS, TOP + (s % 5 ? 20 : 12), 1, s % 5 ? 8 : 16);
  for (let s = 0; s < 96; s += 10) text(c, `${floor(s / 60)}:${pad(s % 60)}`, X0 + s * PPS + 5, TOP + 17, 18);
  for (const [name, y, h] of [["T1", 712, 36], ["V1", 756, 138], ["A1", 902, 150]]) {
    c.fillStyle = WELL; c.fillRect(X0, y, 1800, h); c.fillStyle = "#23252f"; c.fillRect(28, y, 28, h); text(c, name, 42, y + h / 2 + 7, 20, DIM, "center");
  }
  L.forEach((row, i) => {                                           // the lyrics, a caption clip a line
    const a = row[0][1], b = min(row.at(-1)[1] + .7, L[i + 1]?.[0][1] ?? END), x = X0 + a * PPS;
    c.fillStyle = T >= a && T < b ? GOLD : "#8d7420"; c.beginPath(); c.roundRect(x, 712, (b - a) * PPS - 2, 36, 4); c.fill();
    c.save(); c.clip(); text(c, row.map(v => v[0]).join(" ").toUpperCase(), x + 5, 737, 20, "#1a1503"); c.restore();
  });
  c.fillStyle = "#0f2a1f"; c.beginPath(); c.roundRect(X0, 902, 1800, 150, 6); c.fill();           // the song
  WAVE.forEach((v, i) => { c.fillStyle = X0 + i * 6 + 3 < px ? "#5df0a0" : "#2f9c62"; c.fillRect(X0 + i * 6 + 1, 986 - 60 * v, 4, 120 * v + 1); });
  text(c, "HELPY-SONG.WAV", X0 + 8, 923, 20, "#8fe8b8");
  SHOTS.forEach(([name, at], n) => {                                // the film's own shots, lying askew until "every frame in line"
    const b = SHOTS[n + 1]?.[1] ?? END, w = (b - at) * PPS - 2, hit = L[16][2 + (n > 3) + (n > 6) + (n > 9)][1];
    const a = 1 - pop(ramp(T, hit, hit + .2)), snap = T < hit ? 0 : 1 - ramp(T, hit, hit + .35), box = () => { c.beginPath(); c.roundRect(0, 0, w, 138, 6); };
    c.save(); c.translate(X0 + at * PPS + w / 2 + a * rnd(n * 3 + 3, -8, 8), 825 + a * rnd(n * 3 + 2, -18, 18)); c.rotate(a * rnd(n * 3 + 1, -.12, .12)); c.translate(-w / 2, -69);
    c.save(); box(); c.clip(); c.fillStyle = "#3a3f8f"; c.fillRect(0, 0, w, 26); pic(c, n, 0, 26, w, 112); text(c, name.toUpperCase(), 6, 20, 20, "#e6e8ff"); c.restore();
    box(); c.lineWidth = 2; c.strokeStyle = T >= at && T < b ? WARM : "#565cc0"; c.stroke();
    if (snap) { c.fillStyle = `rgba(255,255,255,${.35 * snap})`; c.fill(); c.strokeStyle = `rgba(255,255,255,${snap})`; c.lineWidth = 4; c.stroke(); }
    c.restore();
  });
  for (const [, at] of L[17].slice(1)) if (T >= at) {               // a marker a word, left where the spark was
    const x = X0 + at * PPS;
    c.fillStyle = "rgba(255,216,74,.4)"; c.fillRect(x - .75, TOP + 14, 1.5, 368 * ramp(T, at, at + .2)); pin(c, x, TOP, pop(ramp(T, at, at + .2)));
  }
  c.fillStyle = lit ? WARM : "#5d6173"; c.fillRect(px - 1, TOP, 2, 382);                          // the playhead, dull without its spark
  if (!lit) { c.strokeStyle = "#5d6173"; c.lineWidth = 2; c.beginPath(); c.arc(px, TOP - 6, 8, 0, 7); c.stroke(); }
}

/** The reveal and the end card at film second T (83.2 to the end), 1920 by 1080; ready must have resolved. */
export function edit(T) {
  if (!WHITE) build();
  const c = S, k = ease(ramp(T, 83.3, 85.2)) - ease(ramp(T, AWAY, 94));      // 0: the monitor is the whole frame; 1: the whole editor
  const x = MON.x * k, y = MON.y * k, w = lerp(W, MON.w, k), z = w / MON.w, cam = () => c.setTransform(z, 0, 0, z, x - MON.x * z, y - MON.y * z);
  screen(T);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  if (k > 0) { c.fillStyle = "#0c0d11"; c.fillRect(0, 0, W, H); cam(); chrome(c, T); c.setTransform(1, 0, 0, 1, 0, 0); }
  c.drawImage(M.canvas, x, y, w, w * 9 / 16);
  if (T < OUT) return c;

  cam();                                                            // the spark, out of the film
  const [sx, sy, r] = out(T), landed = ramp(T, HEAD, HEAD + .35);
  if (T < HEAD || (T >= AWAY && T < HOME)) for (let j = 7; j; j--) { const [gx, gy, gr] = out(T - j * .022); c.globalAlpha = .55 * (1 - j / 8); ember(c, gx, gy, gr * (1 - j / 10)); }
  c.globalAlpha = 1;
  if (T >= HEAD && landed < 1) { c.strokeStyle = `rgba(255,214,140,${.9 * (1 - landed)})`; c.lineWidth = 1 + 3 * (1 - landed); c.beginPath(); c.arc(sx, sy, 9 + 46 * ease(landed), 0, 7); c.stroke(); }
  if (T >= HOME) { c.fillStyle = "#ffd27a"; c.beginPath(); c.arc(sx, sy, r, 0, 7); c.fill(); }    // the logo's dot, whole
  ember(c, sx, sy, T < HOME ? r : r * .8); spark(c, sx, sy, T < HOME ? r : r * .8, T);
  return c;
}
