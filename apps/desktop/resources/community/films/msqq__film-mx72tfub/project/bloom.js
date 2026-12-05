const svgNS = 'http://www.w3.org/2000/svg';
const byId = (name) => document.getElementById(name);
const defs = byId('defs');
const art = byId('art');
const tau = 2 * Math.PI;
const mix = (from, to, progress) => from + (to - from) * progress;
const out = (progress) => 1 - (1 - progress) ** 3;

function ramp(time, start, end) {
  const progress = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return progress ** 2 * (3 - 2 * progress);
}

function set(element, attrs) {
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
}

function make(parent, tag, attrs = {}) {
  const element = document.createElementNS(svgNS, tag);
  set(element, attrs);
  parent.append(element);
  return element;
}

function gradient(id, attrs, colors, tag = 'linearGradient') {
  const paint = make(defs, tag, { id, ...attrs });
  colors.forEach((color, index) => make(paint, 'stop', {
    offset: [0, .63, 1][index], 'stop-color': color
  }));
}

function tone(from, to, progress) {
  return `rgb(${from.map((value, index) => Math.round(mix(value, to[index], progress))).join(',')})`;
}

function path(parent, drawing, attrs = {}) {
  return make(parent, 'path', { d: drawing, ...attrs });
}

function circle(parent, radius, attrs = {}) {
  return make(parent, 'circle', { r: radius, ...attrs });
}

function text(parent, left, top, value, style = 'label', anchor = 'start') {
  const element = make(parent, 'text', { x: left, y: top, class: style, 'text-anchor': anchor });
  element.textContent = value;
  return element;
}

gradient('night', { cx: '62%', cy: '48%', r: '69%' }, ['#3b2859', '#221838', '#151029'], 'radialGradient');
gradient('day', { cx: '62%', cy: '49%', r: '76%' }, ['#fff4dc', '#f5e6e6', '#e9d9eb'], 'radialGradient');
gradient('gold', { cx: '.38', cy: '.3', r: '.75' }, ['#fff1a0', '#ffc966', '#f47e60'], 'radialGradient');
const palette = {
  violet: ['#5934aa', '#9467e3', '#cbaaff'],
  melon: ['#bc426f', '#ed7366', '#ffb17b'],
  saffron: ['#e56451', '#ffac54', '#ffe194'],
  mint: ['#287e82', '#7ed9b0', '#dbf9ad'],
  rose: ['#9f4da9', '#e37ab7', '#f8b9c6']
};
Object.entries(palette).forEach(([name, colors]) => gradient(name, { x1: '0', y1: '1', x2: '.82', y2: '0' }, colors));

let noiseSeed = 91357;
function random() {
  noiseSeed = (Math.imul(1664525, noiseSeed) + 1013904223) >>> 0;
  return noiseSeed / 4294967296;
}

const paper = byId('paper');
for (let index = 0; index < 1700; index += 1) {
  circle(paper, (.35 + random() * .53).toFixed(2), {
    cx: (random() * 183).toFixed(2), cy: (random() * 167).toFixed(2),
    fill: random() > .48 ? '#fff6dd' : '#241032', opacity: (.11 + random() * .36).toFixed(2)
  });
}

const layout = make(defs, 'g', { id: 'layout', fill: 'currentColor' });
const grid = make(layout, 'g', { fill: 'none', stroke: 'currentColor' });
make(grid, 'rect', { x: 64, y: 58, width: 1792, height: 964, rx: 19, opacity: .30 });
path(grid, 'M64 121h1792M64 958h1792M563 121v837M1736 121v837', { opacity: .17 });
path(grid, 'M116 90h54m-54 0v13m1706-13h-54m54 0v13M116 990h54m-54 0v-13m1706 13h-54m54 0v-13', { opacity: .62 });
path(grid, 'M556 121h14m-7-7v14m1166-7h14m-7-7v14M556 958h14m-7-7v14m1166-7h14m-7-7v14', { opacity: .56 });
text(layout, 205, 97, 'MOTION STUDY');
text(layout, 1729, 97, 'BOTANICAL SERIES', 'label', 'end');
text(layout, 205, 996, 'FIG. 01');
text(layout, 1729, 996, 'BLOOM / 10\u2033', 'label', 'end');
const intro = make(layout, 'g');
circle(intro, 7.5, { cx: 146, cy: 209, fill: '#ef897f' });
path(intro, 'M165 209h47', { stroke: 'currentColor', opacity: .55 });
text(intro, 230, 215, 'FROM SEED TO COLOR');
const titleA = text(make(layout, 'g', { 'clip-path': 'url(#typeA)' }), 133, 366, '\u51e0\u4f55', 'title');
const titleB = text(make(layout, 'g', { 'clip-path': 'url(#typeB)' }), 133, 512, '\u82b1\u56ed', 'title');
const subtitle = make(layout, 'g');
path(subtitle, 'M140 559h296', { stroke: 'currentColor', opacity: .37 });
text(subtitle, 140, 606, 'A Garden in Motion', 'subtitle');
const swatches = make(layout, 'g', { transform: 'translate(141 779)' });
path(swatches, 'M0 0h119', { stroke: 'currentColor', opacity: .27 });
['#f68b79', '#b891f4', '#8bdcb2', '#ffc66d'].forEach((fill, index) => {
  circle(swatches, 7, { cx: 7 + 35 * index, cy: 29, fill });
});

const draft = make(art, 'g', { fill: 'none', stroke: 'currentColor' });
path(draft, 'M-530 0H530M0-386V386', { opacity: .19, 'stroke-dasharray': '2 8' });
circle(draft, 363, { opacity: .27, 'stroke-dasharray': '1 8' });
circle(draft, 317, { opacity: .18 });
circle(draft, 188, { opacity: .21, 'stroke-dasharray': '4 8' });
const dial = make(draft, 'g');
for (let index = 0; index < 48; index += 1) {
  const cardinal = index % 6 === 0;
  path(dial, cardinal ? 'M0 -368v-12' : 'M0 -370v-5', {
    opacity: cardinal ? .52 : .26, transform: `rotate(${index * 7.5})`
  });
}
const backOrbits = make(draft, 'g', { transform: 'rotate(-22)' });
make(backOrbits, 'ellipse', { rx: 490, ry: 204, opacity: .56 });
make(backOrbits, 'ellipse', { rx: 519, ry: 230, opacity: .22, 'stroke-dasharray': '4 10' });

const starfield = make(art, 'g');
const starNight = [[255, 190, 153], [195, 164, 247], [164, 224, 191]];
const starDay = [[174, 86, 117], [130, 84, 170], [70, 143, 122]];
const stars = [
  [-438, -208, .79], [-309, -298, .33], [-150, -355, .55], [208, -336, .40],
  [415, -280, 1.02], [459, -250, .41], [510, -104, .55], [412, 232, .88],
  [479, 173, .31], [318, 282, .42], [167, 353, .78], [-212, 340, .32],
  [-398, 248, 1.03], [-470, 191, .54], [-501, 37, .35], [78, -382, .23]
].map(([left, top, size]) => ({ left, top, size, mark: make(starfield, 'use', { href: '#glint' }) }));

const plant = make(art, 'g');
const bladeRing = make(plant, 'g');
const petalRing = make(plant, 'g');
const heartRing = make(plant, 'g');
const vein = { fill: 'none', stroke: '#fff3de', 'stroke-opacity': .55, 'stroke-width': 1.2, 'stroke-linecap': 'round' };
const bladeColors = ['violet', 'mint', 'rose', 'saffron'];
const blades = Array.from({ length: 12 }, (_, index) => {
  const blade = make(bladeRing, 'g');
  path(blade, 'M0-23C-44-87-95-185-44-279C-23-320 15-345 55-369C46-307 54-237 36-157C27-108 18-69 0-23Z', {
    fill: `url(#${bladeColors[index % 4]})`, opacity: index % 2 ? .75 : .88
  });
  path(blade, 'M0-37C-21-126-44-219 36-342', { ...vein, 'stroke-opacity': .40 });
  return blade;
});

const petalColors = ['melon', 'violet', 'saffron', 'rose', 'melon', 'violet'];
const petals = Array.from({ length: 12 }, (_, index) => {
  const petal = make(petalRing, 'g');
  path(petal, 'M0-26C-43-74-100-141-91-210C-85-266-43-308 2-320C29-327 57-314 67-290C93-234 55-127 0-26Z', {
    fill: `url(#${petalColors[index % 6]})`, stroke: '#ffede2', 'stroke-opacity': .35, 'stroke-width': 1.35
  });
  path(petal, 'M0-28C-7-95-49-188-25-254C-14-283 6-308 29-319C75-316 83-274 68-223C58-157 23-72 0-28Z', {
    fill: index % 3 === 1 ? '#352168' : '#a93759', opacity: .17
  });
  path(petal, 'M0-38C-23-121-52-235 18-295M-12-130C-28-156-49-171-65-187M-15-175C-8-198 7-218 25-231', vein);
  return petal;
});

const hearts = Array.from({ length: 8 }, (_, index) => {
  const heart = make(heartRing, 'g');
  path(heart, 'M0-17C-55-51-93-120-54-168C-38-188-7-201 32-196C17-168 53-142 48-103C44-64 21-38 0-17Z', {
    fill: `url(#${index % 2 ? 'violet' : 'mint'})`, stroke: '#f9f3dc', 'stroke-opacity': .43, 'stroke-width': 1.18
  });
  path(heart, 'M0-29C-23-70-54-134 16-181', vein);
  circle(heart, 2.25, { cx: 16, cy: -181, fill: '#fff5d9', opacity: .80 });
  return heart;
});

const core = make(plant, 'g');
circle(core, 56, { fill: '#3a2259', stroke: '#f5b683', 'stroke-width': 1.5 });
circle(core, 47, { fill: 'url(#gold)' });
circle(core, 36.5, { fill: 'none', stroke: '#6c3859', 'stroke-opacity': .44, 'stroke-dasharray': '1 4' });
for (let index = 0; index < 30; index += 1) {
  const radius = Math.sqrt((index + 2) / 32) * 32;
  const angle = index * 2.39996;
  circle(core, index % 3 ? 1.4 : 2.1, {
    cx: radius * Math.cos(angle), cy: radius * Math.sin(angle), fill: '#6d3956', opacity: .49 + index % 4 * .13
  });
}
circle(core, 5, { fill: '#fff7d1' });

const foreground = make(art, 'g', { transform: 'rotate(-22)', fill: 'none' });
const orbit = path(foreground, 'M490 0A490 204 0 0 1-490 0', { pathLength: 1, 'stroke-width': 2.2 });
const orbitFine = path(foreground, 'M474 0A474 179 0 0 1-474 0', { pathLength: 1, stroke: '#c5a5e9' });
const comet = make(foreground, 'g');
circle(comet, 12, { fill: '#ffd391', opacity: .26 });
circle(comet, 4.8, { fill: '#ffcc81' });
const seed = make(art, 'g', { fill: 'none' });
circle(seed, 77, { stroke: '#cfaef8', opacity: .53, 'stroke-dasharray': '3 7' });
circle(seed, 56, { stroke: '#fa9f84', opacity: .86 });
circle(seed, 34, { fill: 'url(#gold)' });
make(seed, 'use', { href: '#glint', fill: '#fff9d3', transform: 'scale(.73)' });

const iris = byId('iris');
const wash = byId('wash');
const washEdge = byId('washEdge');
const washEcho = byId('washEcho');

function frame(time) {
  const burst = ramp(time, 1.0, 4.5);
  const turn = ramp(time, 5.12, 6.84);
  const settle = ramp(time, 6.65, 9.2);
  const washRadius = 1510 * ramp(time, 5.42, 6.92);
  const artTone = ramp(washRadius, 105, 478);
  set(iris, { r: washRadius });
  set(washEdge, { r: washRadius });
  set(washEcho, { r: Math.max(0, washRadius - 23) });
  set(wash, { opacity: ramp(time, 5.42, 5.7) * (1 - ramp(time, 6.45, 6.86)) });

  set(intro, { opacity: ramp(time, .07, .94) });
  set(titleA, { transform: `translate(0 ${116 * (1 - out(ramp(time, .3, 1.49)))})`, opacity: ramp(time, .30, .79) });
  set(titleB, { transform: `translate(0 ${116 * (1 - out(ramp(time, .48, 1.72)))})`, opacity: ramp(time, .48, .97) });
  set(subtitle, { opacity: .89 * ramp(time, 1.12, 2.33), transform: `translate(${26 * (1 - ramp(time, 1.12, 2.33))} 0)` });
  set(swatches, { opacity: .92 * ramp(time, 2.1, 3.3) });

  set(draft, { color: tone([212, 185, 247], [99, 66, 113], artTone), opacity: mix(.43, .89, ramp(time, .03, 3.03)) });
  set(dial, { transform: `rotate(${-18 + 29 * burst - 11 * turn})` });
  set(backOrbits, { opacity: mix(.42, 1, ramp(time, .24, 2.45)) });

  const breath = 1 + .018 * Math.sin(time * 2.8) + .11 * Math.sin(Math.PI * turn);
  const spin = -31 + 31 * burst + 31 * turn - 7 * settle;
  set(plant, { transform: `scale(${breath})` });
  set(bladeRing, { transform: `rotate(${-16 + spin * .69})` });
  set(petalRing, { transform: `rotate(${spin})` });
  set(heartRing, { transform: `rotate(${11 - spin * .77})` });

  blades.forEach((blade, index) => {
    const growth = ramp(time, 1.73 + index * .076, 3.3 + index * .076);
    const size = (.20 + .80 * out(growth)) * (index % 2 ? .91 : 1);
    set(blade, { opacity: growth, transform: `rotate(${index * 30 + 34 * (1 - growth)}) scale(${size})` });
  });
  petals.forEach((petal, index) => {
    const growth = ramp(time, 1.13 + index * .105, 2.77 + index * .105);
    const length = (.17 + .83 * out(growth)) * (index % 2 ? .87 : 1) * (1 + .027 * Math.sin(time * 3.1 - index * .58));
    const width = (.25 + .75 * growth) * (index % 2 ? 1.02 : .98);
    set(petal, { opacity: ramp(growth, 0, .48), transform: `rotate(${index * 30 - 49 * (1 - growth)}) scale(${width} ${length})` });
  });
  hearts.forEach((heart, index) => {
    const growth = ramp(time, 2.15 + index * .083, 3.71 + index * .083);
    const size = (.19 + .81 * out(growth)) * (index % 2 ? .86 : 1);
    set(heart, { opacity: ramp(growth, 0, .55), transform: `rotate(${index * 45 + 61 * (1 - growth)}) scale(${size})` });
  });

  const center = ramp(time, 1.44, 3.13);
  set(core, { opacity: center, transform: `rotate(${15 * burst - 30 * turn}) scale(${.47 + .53 * out(center)})` });
  set(seed, { opacity: 1 - ramp(time, 1.28, 2.43), transform: `scale(${.90 + .11 * Math.sin(time * 4.7) + .55 * ramp(time, .81, 1.66)})` });

  const trail = ramp(time, .55, 3.8);
  set(orbit, { 'stroke-dasharray': `${trail} 1`, opacity: mix(.87, .79, artTone), stroke: tone([255, 188, 130], [152, 76, 106], artTone) });
  set(orbitFine, { 'stroke-dasharray': `${ramp(time, 1.35, 4.9)} 1`, opacity: ramp(time, 1.18, 3.4) * .52 });
  const orbitAngle = Math.PI * trail + tau * ramp(time, 4, 9.9);
  set(comet, { transform: `translate(${490 * Math.cos(orbitAngle)} ${204 * Math.sin(orbitAngle)})`, opacity: ramp(time, .29, .77) * mix(.95, .74, artTone) });

  stars.forEach(({ left, top, size, mark }, index) => {
    const arrival = ramp(time, .35 + (index % 6) * .47, 1.41 + (index % 6) * .47);
    const flicker = .84 + .16 * Math.sin(time * (3.14 + index % 3) + index * 1.7);
    const flutter = 1 + .012 * Math.sin(time * 2 + index);
    const colorIndex = index % starNight.length;
    const distance = Math.hypot(left, top);
    const light = ramp(washRadius, distance - 18, distance + 20);
    set(mark, {
      fill: tone(starNight[colorIndex], starDay[colorIndex], light), opacity: arrival * flicker,
      transform: `translate(${left * flutter} ${top * flutter}) rotate(${15 * turn}) scale(${size * flicker * arrival})`
    });
  });
}

window.film = { frame, duration: 10 };
frame(0);
