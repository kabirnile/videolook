// Shared by the draft pages: the song's word times, the shot list, and the small engine
// that fills each lyric element and shows every word on the second it is sung.

// One row per sung line, "word@film second" (measured on the isolated voice).
export const L = [
  "You@7.74 built@7.94 something@8.28 good,@8.78 but@9.39 the@9.79 world@9.87 walks@10.41 by@10.68",
  "A@11.78 spark@11.89 in@12.24 your@12.48 hands,@12.59 too@13.44 shy@13.60 to@14.46 fly@14.76",
  "So@15.49 we@15.74 sketch@15.93 it@16.18 a@16.44 road,@16.79 one@17.44 line@17.93 at@18.24 a@18.54 time@18.68",
  "Give@19.89 it@20.33 a@20.46 face,@20.77 a@21.79 reason,@21.98 a@22.50 rhyme@22.78",
  "One@23.57 breath.@23.78 One@24.59 brush.@24.93 The@25.77 mountains@25.90 wake.@26.97",
  "Your@27.75 story@27.97 knows@28.94 which@29.43 road@29.78 to@30.43 take.@30.73",
  "Hey!@31.49 Now@32.44 they@32.79 see@32.97 you,@33.26 now@33.58 they@33.98 feel@34.06 it@34.45 too@34.70",
  "HELPY@35.24 think,@36.88 create,@37.70 amplify@39.26 you@39.79",
  "Press@47.20 start@48.26 you're@48.76 braver@48.94 than@49.81 you@50.26 knew@50.61",
  "Every@51.14 level@52.28 up@53.09 looks@53.29 good@53.79 on@54.28 you@54.75",
  "Paper@55.87 and@56.25 glue,@56.70 folded@57.98 with@58.47 care@58.69",
  "A@59.26 handmade@59.87 world,@60.48 and@61.24 you@61.71 belong@62.22 there@62.72",
  "Higher@63.87 now@64.97 look@65.46 how@65.71 far,@65.97 how@66.46 strong@66.72",
  "The@67.74 world@67.91 that@68.29 walked@68.58 by@68.86 is@69.47 singing@69.94 along@70.43",
  "Hey!@75.42 Now@76.47 they@76.78 see@76.99 you,@77.31 now@77.48 they@77.80 feel@77.96 it@78.58 too@78.80",
  "Your@79.12 story,@79.95 remembered@80.72 that's@81.44 what@81.97 we@82.26 do@82.73",
  "One@83.24 story,@84.46 every@86.08 frame@86.44 in@86.76 line@86.94",
  "HELPY.@87.44 Think.@88.94 Create.@89.73 Amplify.@91.00",
].map(row => row.split(" ").map(w => { const [text, at] = w.split("@"); return [text, +at]; }));

// The shots end to end: page, film second it starts, the world it is drawn in.
export const SHOTS = [
  ["00-hook", 0, "dark"], ["01-real", 7.6, "real"], ["02-sketch", 15.9, "sketch"], ["03-ink", 23.5, "ink"],
  ["04-neon", 31.45, "neon"], ["05-break", 40.6, "neon"], ["06-pixel", 48, "pixel"], ["07-paper", 55.8, "paper"],
  ["08-flight", 63.84, "flight"], ["09-riser", 73, "flight"], ["10-chorus", 75.4, "chorus"], ["11-reveal", 83.2, "ui"],
  ["12-end", 93, "ui"],
];
export const END = 96.5;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ramp = (t, a, b) => clamp((t - a) / (b - a));          // 0 before a, 1 after b
export const ease = x => x * x * (3 - 2 * x);
export const lerp = (a, b, k) => a + (b - a) * k;
export const hash = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };   // a fixed "random" 0..1
export const $ = s => document.querySelector(s);
export const $$ = s => [...document.querySelectorAll(s)];
// Moves an element away from where its style puts it; scale and rotation only when given.
export const put = (el, x = 0, y = 0, s, r) => {
  el.style.translate = `${x}px ${y}px`;
  if (s !== undefined) el.style.scale = s;
  if (r !== undefined) el.style.rotate = `${r}deg`;
};

// A shot: `start` is the film second the page begins at, so the page's code can speak in song seconds.
// Every element with data-line="n" (and data-words="a-b", data-out="film second") gets its words,
// each one hidden until it is sung. draw(T) moves the rest; T is the film second.
export function shot(start, duration, draw) {
  const words = [];
  for (const el of $$("[data-line]")) {
    const row = L[el.dataset.line - 1];
    const [a, b = a] = (el.dataset.words || `1-${row.length}`).split("-").map(Number);
    const out = el.dataset.out ? el.dataset.out - start : 1e9;
    for (const [text, at] of row.slice(a - 1, b)) {
      const s = el.appendChild(Object.assign(document.createElement("span"), { className: "w", textContent: text }));
      el.append(" ");
      words.push({ s, at: at - start, out });
    }
  }
  window.film = {
    duration,
    ready: new Promise(r => document.readyState === "complete" ? r() : addEventListener("load", r)),
    frame(t) {
      for (const { s, at, out } of words) {
        s.style.opacity = ramp(t, at, at + .08) * (1 - ramp(t, out, out + .2));
        s.style.scale = 1 + .35 * (1 - ease(ramp(t, at, at + .22)));      // a small pop as it lands
      }
      draw?.(t + start);
    },
  };
}
