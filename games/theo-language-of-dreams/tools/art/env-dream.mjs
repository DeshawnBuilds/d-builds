// Dream-realm temporary illustrations: Threshold, Great Library, Meadow,
// dream globes, the navy-violet orb and floating books.
// Run: node tools/art/env-dream.mjs   (see tools/art/CONTRACT.md)
import { P, envSvg, spriteSvg, save, rng } from "./lib.mjs";

const f = (n) => (Math.round(n * 10) / 10).toString();
const blur = (id, d, pad = 40) =>
  `<filter id="${id}" x="-${pad}%" y="-${pad}%" width="${100 + 2 * pad}%" height="${100 + 2 * pad}%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
const blurU = (id, d) =>
  `<filter id="${id}" filterUnits="userSpaceOnUse" x="-300" y="-300" width="1900" height="1400"><feGaussianBlur stdDeviation="${d}"/></filter>`;
const lin = (id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const rad = (id, stops, cx = 0.5, cy = 0.5, r = 0.5) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops
    .map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
const FULL = `x="-64" y="-36" width="1408" height="792"`;

function stars(r, n, { x0 = -64, x1 = 1344, y0 = -36, y1 = 500, max = 1.5, gold = 0.15, fade = true } = {}) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * r() * (y1 - y0) * (fade ? 1 : 1) + (fade ? 0 : r() * 0);
    const rr = 0.4 + r() * r() * max;
    const c = r() < gold ? P.libraryGold : r() < 0.3 ? P.starSilver : P.moonWhite;
    const o = 0.35 + r() * 0.6;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${c}" opacity="${f(o * 10) / 10}"/>`;
    if (rr > max * 0.8 + 0.3) s += sparkle(x, y, rr * 4.5, c, o * 0.8);
  }
  return s;
}
function sparkle(x, y, s, c, o = 1) {
  const t = s * 0.12;
  return `<path d="M${f(x)} ${f(y - s)}Q${f(x + t)} ${f(y - t)} ${f(x + s)} ${f(y)}Q${f(x + t)} ${f(y + t)} ${f(x)} ${f(y + s)}Q${f(x - t)} ${f(y + t)} ${f(x - s)} ${f(y)}Q${f(x - t)} ${f(y - t)} ${f(x)} ${f(y - s)}Z" fill="${c}" opacity="${f(o)}"/>`;
}

/* ───────────────────────── THRESHOLD ───────────────────────── */
{
  const r = rng(11);
  const defs =
    lin("sky", [[0, "#131a33"], [0.35, "#2a2a5c"], [0.7, "#5a4a9c"], [1, "#8a78c4"]]) +
    blurU("b60", 60) + blurU("b30", 30) +
    rad("neb1", [[0, P.softViolet, 0.65], [1, P.softViolet, 0]]) +
    rad("neb2", [[0, P.dreamBlue, 0.6], [1, P.dreamBlue, 0]]) +
    rad("neb3", [[0, P.glowCoral, 0.32], [1, P.glowCoral, 0]]) +
    rad("neb4", [[0, P.libraryGold, 0.22], [1, P.libraryGold, 0]]) +
    rad("neb5", [[0, P.starSilver, 0.22], [1, P.starSilver, 0]]);
  let body = `<rect ${FULL} fill="url(#sky)"/>`;
  body += `<ellipse cx="240" cy="210" rx="520" ry="230" fill="url(#neb2)"/>`;
  body += `<ellipse cx="1020" cy="120" rx="480" ry="240" fill="url(#neb1)"/>`;
  body += `<ellipse cx="300" cy="560" rx="560" ry="230" fill="url(#neb3)"/>`;
  body += `<ellipse cx="1120" cy="600" rx="460" ry="220" fill="url(#neb1)"/>`;
  body += `<ellipse cx="760" cy="330" rx="620" ry="430" fill="url(#neb4)"/>`;
  body += `<ellipse cx="640" cy="760" rx="900" ry="200" fill="url(#neb4)"/>`;
  // soft milky ribbon
  body += `<ellipse cx="560" cy="170" rx="700" ry="90" fill="url(#neb5)" transform="rotate(-8 560 170)"/>`;
  body += `<ellipse cx="700" cy="540" rx="760" ry="120" fill="url(#neb1)" opacity=".6" transform="rotate(5 700 540)"/>`;
  body += stars(r, 260, { y1: 780, max: 1.7, gold: 0.22 });
  for (let i = 0; i < 9; i++) body += sparkle(-40 + r() * 1360, -20 + r() * 700, 5 + r() * 7, r() < 0.5 ? P.libraryGold : P.moonWhite, 0.75);
  save("environments/threshold/far.svg", envSvg(defs, body));

  // fg: cloud wisps
  const rc = rng(5);
  const d2 = blurU("c26", 22) + blurU("c12", 9) + blurU("c50", 50) +
    lin("cl", [[0, "#ded8f6", 0.95], [0.5, "#a99bdc", 0.85], [1, "#4a3f86", 0.9]]);
  let fg = "";
  const puff = (cx, cy, w, h, n, seed) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5;
      const x = cx + t * w + (rc() - 0.5) * 40, y = cy - Math.cos(t * Math.PI) * h * (0.5 + rc() * 0.5);
      const rr = h * (0.55 + rc() * 0.6);
      s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rr * 1.5)}" ry="${f(rr)}"/>`;
    }
    return s;
  };
  fg += `<g fill="#3a3070" opacity=".75" filter="url(#c50)">${puff(640, 770, 1500, 70, 14)}</g>`;
  fg += `<g fill="url(#cl)" filter="url(#c26)" opacity=".9">${puff(120, 735, 620, 70, 8)}${puff(1180, 725, 600, 80, 8)}${puff(640, 780, 700, 40, 7)}</g>`;
  fg += `<g fill="${P.moonWhite}" filter="url(#c12)" opacity=".42">${puff(60, 690, 380, 22, 9)}${puff(1230, 672, 360, 24, 9)}${puff(520, 748, 300, 14, 6)}${puff(860, 742, 280, 14, 6)}</g>`;
  fg += `<g fill="${P.libraryGold}" filter="url(#c26)" opacity=".22">${puff(1150, 668, 300, 18, 4)}${puff(200, 690, 260, 16, 4)}</g>`;
  save("environments/threshold/fg.svg", envSvg(d2, fg));

  // moon sprite
  const rm = rng(23);
  const R = 268, C = 360;
  const md =
    rad("halo", [[0.6, P.moonWhite, 0.55], [0.78, P.starSilver, 0.28], [0.9, P.softViolet, 0.12], [1, P.softViolet, 0]]) +
    rad("disk", [[0, "#ffffff"], [0.45, P.moonWhite], [0.8, "#cfdcf0"], [1, "#9fb6dc"]], 0.42, 0.38, 0.72) +
    rad("shade", [[0.55, P.dreamBlue, 0], [1, P.dreamBlue, 0.5]], 0.5, 0.5, 0.5) +
    lin("sheen", [[0, P.libraryGold, 0], [0.5, P.libraryGold, 0.35], [1, P.libraryGold, 0]], 0, 0, 1, 0) +
    blur("m3", 3) + blur("m9", 9) + blur("m18", 18) +
    `<clipPath id="mc"><circle cx="${C}" cy="${C}" r="${R}"/></clipPath>`;
  let m = `<circle cx="${C}" cy="${C}" r="358" fill="url(#halo)"/>`;
  m += `<circle cx="${C}" cy="${C}" r="${R}" fill="url(#disk)"/>`;
  let inner = "";
  // soft maria as pools
  for (const [x, y, a, b, o] of [[270, 260, 90, 50, 0.2], [440, 330, 110, 60, 0.16], [330, 460, 120, 55, 0.18], [480, 500, 70, 34, 0.14], [230, 380, 60, 30, 0.14]])
    inner += `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${P.dreamBlue}" opacity="${o}" filter="url(#m18)"/>`;
  // water ripples: wavy horizontal light bands
  for (let i = 0; i < 34; i++) {
    const y = 110 + i * 15 + (rm() - 0.5) * 8;
    const amp = 2 + rm() * 5, wl = 50 + rm() * 70, ph = rm() * 6;
    const xs = 90 + rm() * 160, xe = xs + 120 + rm() * 320;
    let d = "";
    for (let x = xs; x <= xe; x += 10) d += `${x === xs ? "M" : "L"}${f(x)} ${f(y + Math.sin(x / wl * 6.283 + ph) * amp)}`;
    const light = rm() < 0.8;
    inner += `<path d="${d}" fill="none" stroke="${light ? "#ffffff" : P.dreamBlue}" stroke-opacity="${f(light ? 0.35 + rm() * 0.45 : 0.14 + rm() * 0.16)}" stroke-width="${f(1.2 + rm() * 3)}" stroke-linecap="round"/>`;
  }
  // concentric ripple rings, like drops on a pond
  for (const [x, y, n] of [[300, 300, 3], [450, 430, 4], [280, 470, 2]])
    for (let k = 1; k <= n; k++)
      inner += `<ellipse cx="${x}" cy="${y}" rx="${k * 26}" ry="${k * 9}" fill="none" stroke="#fff" stroke-opacity="${f(0.5 - k * 0.09)}" stroke-width="2"/>`;
  for (let i = 0; i < 70; i++) { const a = rm() * 6.283, d = Math.sqrt(rm()) * 250; inner += `<ellipse cx="${f(C + Math.cos(a) * d)}" cy="${f(C + Math.sin(a) * d)}" rx="${f(2 + rm() * 5)}" ry="${f(0.8 + rm())}" fill="#fff" opacity="${f(0.5 + rm() * 0.5)}"/>`; }
  inner += `<rect x="80" y="330" width="560" height="70" fill="url(#sheen)" filter="url(#m9)" opacity=".7"/>`;
  inner += `<circle cx="${C}" cy="${C}" r="${R}" fill="url(#shade)"/>`;
  inner += `<ellipse cx="290" cy="230" rx="120" ry="70" fill="#fff" opacity=".35" filter="url(#m18)"/>`;
  m += `<g clip-path="url(#mc)">${inner}</g>`;
  m += `<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" filter="url(#m3)"/>`;
  save("environments/threshold/objects/moon.svg", spriteSvg(720, 720, md, m));
}

/* ───────────────────────── GREAT LIBRARY ───────────────────────── */
const BOOKS = ["#6b4f6e", "#3e5a86", "#7b5a44", "#55664f", "#8a6a3a", "#4b4478", "#2f4468", "#94704a", "#5d3f4a"];
function bookRow(r, x0, x1, y, h, dim = 1, ws = 1) {
  let s = "", x = x0;
  while (x < x1 - 4) {
    const w = (5 + r() * 9) * ws, hh = h * (0.68 + r() * 0.3);
    if (r() < 0.07) { x += w * 1.5; continue; }
    const c = BOOKS[(r() * BOOKS.length) | 0];
    s += `<rect x="${f(x)}" y="${f(y - hh)}" width="${f(w - 1)}" height="${f(hh)}" rx="1.2" fill="${c}" opacity="${f(dim * (0.75 + r() * 0.25))}"/>`;
    if (r() < 0.35) s += `<rect x="${f(x + 1)}" y="${f(y - hh * 0.75)}" width="${f(w - 3)}" height="1.6" fill="${P.libraryGold}" opacity="${f(0.55 * dim)}"/>`;
    x += w;
  }
  return s;
}
{
  const r = rng(31);
  // FAR: starry ceiling, rings of shelves spiralling up, distant doorway
  const defs =
    rad("dome", [[0, "#3b5a96"], [0.3, "#27407a"], [0.65, "#18254a"], [1, "#101830"]], 0.5, 0.08, 0.95) +
    rad("topglow", [[0, P.libraryGold, 0.5], [0.4, P.softViolet, 0.25], [1, P.softViolet, 0]]) +
    rad("doorglow", [[0, P.libraryGold, 0.75], [0.5, P.atticAmber, 0.25], [1, P.atticAmber, 0]]) +
    lin("door", [[0, "#fff1c4"], [0.5, P.libraryGold], [1, P.atticAmber]]) +
    lin("corr", [[0, "#0d1226", 0.9], [1, "#0d1226", 0]], 0, 0, 1, 0) +
    blur("f4", 4) + blurU("f14", 14) + blurU("f40", 40);
  let b = `<rect ${FULL} fill="url(#dome)"/>`;
  b += `<ellipse cx="640" cy="40" rx="520" ry="260" fill="url(#topglow)"/>`;
  b += stars(r, 170, { y1: 330, x0: 160, x1: 1120, max: 1.5, gold: 0.3 });
  // constellations
  const cons = [[[470, 60], [520, 95], [575, 70], [610, 120], [560, 150]], [[700, 50], [745, 85], [800, 62], [838, 110]], [[620, 10], [655, 38], [690, 14]], [[400, 130], [438, 165], [420, 205]], [[860, 150], [905, 170], [890, 215], [935, 235]]];
  for (const c of cons) {
    b += `<polyline points="${c.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${P.libraryGold}" stroke-opacity=".35" stroke-width="1"/>`;
    for (const [x, y] of c) b += `<circle cx="${x}" cy="${y}" r="2.2" fill="${P.libraryGold}"/><circle cx="${x}" cy="${y}" r="6" fill="${P.libraryGold}" opacity=".18"/>`;
  }
  // gallery rings receding upward (a spiral tower seen from within)
  for (let i = 9; i >= 0; i--) {
    const k = Math.pow(0.8, i);
    const rx = 690 * k, ry = rx * 0.2, cy = 470 - (1 - k) * 470;
    const o = 0.22 + 0.5 * k;
    b += `<ellipse cx="640" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="#0e1733" stroke-opacity="${f(0.75)}" stroke-width="${f(34 * k)}"/>`;
    b += `<ellipse cx="640" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="#6b5a7c" stroke-opacity="${f(o * 0.7)}" stroke-width="${f(20 * k)}" stroke-dasharray="${f(3 + 5 * k)} ${f(0.6 + 1 * k)} ${f(2 + 7 * k)} ${f(0.5 + 1 * k)} ${f(4 + 3 * k)} ${f(0.6 + 1 * k)}"/>`;
    b += `<ellipse cx="640" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="#3e5a86" stroke-opacity="${f(o * 0.5)}" stroke-width="${f(20 * k)}" stroke-dasharray="${f(2 + 3 * k)} ${f(9 + 14 * k)}" stroke-dashoffset="${i * 7}"/>`;
    b += `<ellipse cx="640" cy="${f(cy + 17 * k)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${P.libraryGold}" stroke-opacity="${f(o * 0.75)}" stroke-width="${f(1 + 2 * k)}"/>`;
    b += `<ellipse cx="640" cy="${f(cy - 17 * k)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${P.atticAmber}" stroke-opacity="${f(o * 0.5)}" stroke-width="${f(0.8 + 1.2 * k)}"/>`;
    const n = 10 + i;
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 6.283 + i * 0.5;
      const x = 640 + Math.cos(a) * rx, y = cy + Math.sin(a) * ry + 17 * k;
      b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1 + 2.2 * k)}" fill="${P.libraryGold}" opacity="${f(0.5 + 0.4 * k)}"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(3 + 9 * k)}" fill="${P.libraryGold}" opacity="${f(0.1 + 0.08 * k)}"/>`;
    }
  }
  // golden ribs converging on the ceiling: the tower is one great spiral
  for (let j = 0; j < 14; j++) {
    const a = (j / 14) * 6.283 + 0.22;
    let d = "";
    for (let i = 0; i <= 9; i++) { const k = Math.pow(0.8, i), rx = 690 * k, cy = 470 - (1 - k) * 470; const aa = a + i * 0.16; d += `${i ? "L" : "M"}${f(640 + Math.cos(aa) * rx)} ${f(cy + Math.sin(aa) * rx * 0.2)}`; }
    b += `<path d="${d}" fill="none" stroke="${P.libraryGold}" stroke-opacity="${Math.sin(a) < 0 ? 0.28 : 0.12}" stroke-width="1.6"/>`;
  }
  b += `<ellipse cx="640" cy="90" rx="200" ry="70" fill="${P.libraryGold}" opacity=".16" filter="url(#f40)"/>`;
  // calm the centre so globes read
  b += `<ellipse cx="640" cy="350" rx="470" ry="210" fill="#111a38" opacity=".5" filter="url(#f40)"/>`;
  // lower void haze
  b += `<rect x="-300" y="420" width="1900" height="340" fill="#121a36" opacity=".85" filter="url(#f40)"/>`;
  // distant corridor + gold-and-obsidian doorway at (1120,400)
  b += `<ellipse cx="1120" cy="405" rx="110" ry="120" fill="#0b1024" opacity=".9" filter="url(#f14)"/>`;
  b += `<ellipse cx="1120" cy="400" rx="78" ry="92" fill="url(#doorglow)"/>`;
  b += `<path d="M1094 442 V378 Q1094 356 1120 356 Q1146 356 1146 378 V442 Z" fill="#07080f"/>`;
  b += `<path d="M1094 442 V378 Q1094 356 1120 356 Q1146 356 1146 378 V442" fill="none" stroke="${P.libraryGold}" stroke-width="1.6" stroke-opacity=".9"/>`;
  b += `<path d="M1101 442 V380 Q1101 364 1120 364 Q1139 364 1139 380 V442 Z" fill="url(#door)" opacity=".92"/>`;
  b += `<path d="M1108 442 V384 Q1108 372 1120 372 Q1132 372 1132 384 V442 Z" fill="#fff6d8" opacity=".55" filter="url(#f4)"/>`;
  b += `<path d="M1120 364 V442 M1101 400 H1139" stroke="#07080f" stroke-opacity=".55" stroke-width="1.2"/>`;
  b += `<circle cx="1120" cy="352" r="2.4" fill="${P.libraryGold}"/>`;
  b += `<path d="M1096 444 L1060 500 H1180 L1144 444 Z" fill="${P.libraryGold}" opacity=".16" filter="url(#f4)"/>`;
  save("environments/library/far.svg", envSvg(defs, b));

  // BACK: towering spiral shelves + golden staircases
  const rb = rng(47);
  const bd =
    lin("twL", [[0, "#0f1730"], [0.7, "#1a2748"], [1, "#24345c"]], 0, 0, 1, 0) +
    lin("twR", [[0, "#24345c"], [0.3, "#1a2748"], [1, "#0f1730"]], 0, 0, 1, 0) +
    lin("fadeUp", [[0, "#101830", 0.85], [0.45, "#101830", 0.15], [1, "#101830", 0]]) +
    lin("warmUp", [[0, P.libraryGold, 0], [1, P.libraryGold, 0.16]]) +
    lin("stair", [[0, "#fbe7a6"], [1, P.atticAmber]]) +
    blur("k6", 6) + blurU("k20", 20) +
    `<clipPath id="cl"><path d="M-64 -36 H250 Q205 240 262 520 L262 756 H-64 Z"/></clipPath>` +
    `<clipPath id="cr"><path d="M1344 -36 H1040 Q1066 130 1186 330 L1186 470 Q1100 520 1030 520 L1030 756 H1344 Z"/></clipPath>`;
  const tower = (clip, grad, x0, x1, skew, seed) => {
    const rr = rng(seed);
    let s = `<g clip-path="url(#${clip})"><rect x="${x0 - 40}" y="-60" width="${x1 - x0 + 80}" height="840" fill="url(#${grad})"/>`;
    s += `<g transform="skewY(${skew})">`;
    for (let y = -120; y < 900; y += 58) {
      s += `<rect x="${x0 - 60}" y="${y - 50}" width="${x1 - x0 + 120}" height="50" fill="#0a1024" opacity=".55"/>`;
      s += bookRow(rr, x0 - 60, x1 + 60, y, 46, 0.9, 1.7);
      s += `<rect x="${x0 - 60}" y="${y}" width="${x1 - x0 + 120}" height="5" fill="${P.atticAmber}" opacity=".8"/><rect x="${x0 - 60}" y="${y}" width="${x1 - x0 + 120}" height="1.4" fill="${P.libraryGold}"/>`;
    }
    s += `</g>`;
    // pilasters
    for (let x = x0 + 70; x < x1; x += 100) s += `<rect x="${x}" y="-60" width="9" height="840" fill="#0c1228" opacity=".8"/><rect x="${x + 2}" y="-60" width="1.5" height="840" fill="${P.libraryGold}" opacity=".5"/>`;
    s += `<rect x="${x0 - 40}" y="-60" width="${x1 - x0 + 80}" height="840" fill="url(#fadeUp)"/><rect x="${x0 - 40}" y="300" width="${x1 - x0 + 80}" height="480" fill="url(#warmUp)"/></g>`;
    return s;
  };
  let k = "";
  k += tower("cl", "twL", -64, 262, -9, 3);
  k += tower("cr", "twR", 1030, 1344, 9, 9);
  // gilded tower edges
  k += `<path d="M250 -36 Q205 240 262 520 V756" fill="none" stroke="${P.libraryGold}" stroke-opacity=".55" stroke-width="2.5"/>`;
  k += `<path d="M1040 -36 Q1066 130 1186 330" fill="none" stroke="${P.libraryGold}" stroke-opacity=".5" stroke-width="2.5"/>`;
  // arch around the distant corridor (opening stays transparent)
  k += `<path d="M1030 520 V350 Q1030 288 1120 288 Q1186 288 1186 340 V330 L1186 470 Q1100 520 1030 520 Z M1068 470 H1172 V368 Q1172 322 1120 322 Q1068 322 1068 368 Z" fill="#141d3c" fill-rule="evenodd"/>`;
  k += `<path d="M1068 470 V368 Q1068 322 1120 322 Q1172 322 1172 368 V470" fill="none" stroke="${P.libraryGold}" stroke-opacity=".7" stroke-width="2"/>`;
  k += `<path d="M1054 480 V362 Q1054 306 1120 306 Q1186 306 1186 362" fill="none" stroke="${P.atticAmber}" stroke-opacity=".45" stroke-width="1.5"/>`;
  k += `<circle cx="1120" cy="300" r="4" fill="${P.libraryGold}"/>`;
  // golden staircases hugging the towers
  const stair = (x0, y0, x1, y1, bend, n, w) => {
    let s = "", pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * bend, y = y0 + (y1 - y0) * t;
      pts.push([x, y, w * (1 - t * 0.62)]);
    }
    s += `<path d="M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L")}" fill="none" stroke="${P.libraryGold}" stroke-opacity=".28" stroke-width="${w * 1.5}" filter="url(#k20)"/>`;
    for (let i = 0; i < n; i++) {
      const [x, y, ww] = pts[i], [x2, y2] = pts[i + 1];
      const o = 0.9 - (i / n) * 0.55;
      s += `<path d="M${f(x - ww / 2)} ${f(y)} H${f(x + ww / 2)} L${f(x2 + ww / 2.1)} ${f(y2 + 1)} H${f(x2 - ww / 2.1)} Z" fill="#5a4630" opacity="${f(o)}"/>`;
      s += `<rect x="${f(x - ww / 2)}" y="${f(y - 2.5)}" width="${f(ww)}" height="3" rx="1.5" fill="url(#stair)" opacity="${f(o)}"/>`;
    }
    // handrail
    s += `<path d="M${pts.map((p) => `${f(p[0] - p[2] / 2)} ${f(p[1] - 16 * p[2] / w)}`).join(" L")}" fill="none" stroke="${P.libraryGold}" stroke-opacity=".7" stroke-width="2"/>`;
    s += `<path d="M${pts.map((p) => `${f(p[0] + p[2] / 2)} ${f(p[1] - 16 * p[2] / w)}`).join(" L")}" fill="none" stroke="${P.libraryGold}" stroke-opacity=".7" stroke-width="2"/>`;
    return s;
  };
  k += stair(286, 486, 214, 70, 96, 30, 74);
  k += stair(1000, 498, 1010, 90, -90, 30, 70);
  // hanging lanterns of living light
  for (const [x, y, s] of [[300, 140, 1], [985, 170, 1], [120, 250, 1.2], [1250, 240, 1.2], [60, 470, 1.1], [1290, 520, 1.1]]) {
    k += `<circle cx="${x}" cy="${y}" r="${38 * s}" fill="${P.libraryGold}" opacity=".16" filter="url(#k6)"/><circle cx="${x}" cy="${y}" r="${14 * s}" fill="${P.libraryGold}" opacity=".3"/><circle cx="${x}" cy="${y}" r="${5 * s}" fill="#fff5d0"/>`;
  }
  save("environments/library/back.svg", envSvg(bd, k));

  // MAIN: floor platform with six-ring spiral, balustrade, perch post
  const md =
    rad("floor", [[0, "#4a4f86"], [0.35, "#2b3766"], [0.75, "#1b2548"], [1, "#121a36"]], 0.5, 0.32, 0.75) +
    rad("floorglow", [[0, P.libraryGold, 0.5], [0.5, P.libraryGold, 0.14], [1, P.libraryGold, 0]]) +
    lin("gold", [[0, "#fff0b8"], [0.5, P.libraryGold], [1, P.atticAmber]]) +
    lin("post", [[0, "#6d5630"], [0.45, P.libraryGold], [1, "#5b4526"]], 0, 0, 1, 0) +
    blur("g3", 3) + blurU("g12", 12);
  const ey = (x, cy = 640, rx = 800, ry = 170) => cy - ry * Math.sqrt(Math.max(0, 1 - ((x - 640) / rx) ** 2));
  let m = "";
  m += `<path d="M-160 640 A800 170 0 0 1 1440 640 V760 H-160 Z" fill="url(#floor)"/>`;
  m += `<path d="M-160 640 A800 170 0 0 1 1440 640" fill="none" stroke="${P.libraryGold}" stroke-opacity=".7" stroke-width="3"/>`;
  m += `<path d="M-160 648 A800 170 0 0 1 1440 648" fill="none" stroke="#0b1126" stroke-opacity=".5" stroke-width="6"/>`;
  m += `<ellipse cx="640" cy="600" rx="470" ry="128" fill="url(#floorglow)"/>`;
  // geometry (centre 640,600 rx 420 ry 110)
  const E = (cx, cy, rx, ry, extra) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" ${extra}/>`;
  let geo = "";
  for (let i = 1; i <= 6; i++) geo += E(640, 600, 70 * i, (110 / 6) * i, `stroke="url(#gold)" stroke-opacity="${f(0.95 - i * 0.07)}" stroke-width="${i === 6 ? 3.2 : 2}"`);
  geo += E(640, 600, 432, 113.5, `stroke="${P.atticAmber}" stroke-opacity=".6" stroke-width="1.2"`);
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * 6.283;
    geo += `<line x1="${f(640 + Math.cos(a) * 70)}" y1="${f(600 + Math.sin(a) * 18.3)}" x2="${f(640 + Math.cos(a) * 420)}" y2="${f(600 + Math.sin(a) * 110)}" stroke="${P.libraryGold}" stroke-opacity="${j % 2 ? 0.22 : 0.42}" stroke-width="1.2"/>`;
  }
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * 6.283 + 0.5236;
    geo += E(640 + Math.cos(a) * 210, 600 + Math.sin(a) * 55, 210, 55, `stroke="${P.starSilver}" stroke-opacity=".3" stroke-width="1.3"`);
    const x = 640 + Math.cos(a) * 420, y = 600 + Math.sin(a) * 110;
    geo += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="9" ry="4" fill="${P.libraryGold}"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="22" ry="9" fill="${P.libraryGold}" opacity=".25"/>`;
  }
  let sp = "";
  for (let t = 0; t <= 6.001; t += 0.02) {
    const rr = t / 6, a = t * 6.283 - 1.57;
    sp += `${t === 0 ? "M" : "L"}${f(640 + Math.cos(a) * 420 * rr)} ${f(600 + Math.sin(a) * 110 * rr)}`;
  }
  geo += `<path d="${sp}" fill="none" stroke="#fff3c8" stroke-opacity=".8" stroke-width="2.4" stroke-linecap="round"/>`;
  geo += `<ellipse cx="640" cy="600" rx="16" ry="5" fill="#fff6d6"/>`;
  m += `<g opacity=".5" filter="url(#g12)">${geo}</g>` + geo;
  // floor tiles sheen
  m += `<ellipse cx="640" cy="700" rx="700" ry="60" fill="#0e1530" opacity=".45" filter="url(#g12)"/>`;
  // balustrade along the back rim, open in the middle
  let bal = "";
  const seg = (xa, xb) => {
    let top = "", s = "";
    for (let x = xa; x <= xb; x += 10) top += `${x === xa ? "M" : "L"}${x} ${f(ey(x) - 44)}`;
    for (let x = xa; x <= xb; x += 34) {
      const y = ey(x);
      s += `<path d="M${x - 3} ${f(y)} Q${x - 7} ${f(y - 22)} ${x - 2.5} ${f(y - 42)} H${x + 2.5} Q${x + 7} ${f(y - 22)} ${x + 3} ${f(y)} Z" fill="url(#post)" opacity=".85"/>`;
    }
    s += `<path d="${top}" fill="none" stroke="#5b4526" stroke-width="9" stroke-linecap="round"/><path d="${top}" fill="none" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/>`;
    for (const x of [xa, xb]) {
      const y = ey(x);
      s += `<rect x="${x - 7}" y="${f(y - 58)}" width="14" height="${60}" rx="4" fill="url(#post)"/><circle cx="${x}" cy="${f(y - 64)}" r="9" fill="url(#gold)"/><circle cx="${x}" cy="${f(y - 64)}" r="22" fill="${P.libraryGold}" opacity=".22"/>`;
    }
    return s;
  };
  bal += seg(-60, 110) + seg(270, 490) + seg(790, 1010) + seg(1170, 1340);
  m += bal;
  // perch post: top surface at (190,380)
  m += `<ellipse cx="190" cy="566" rx="46" ry="11" fill="#0b1126" opacity=".6" filter="url(#g3)"/>`;
  m += `<path d="M168 566 Q190 548 212 566 Q190 576 168 566 Z" fill="url(#post)"/>`;
  m += `<path d="M183 560 Q186 470 184 396 H196 Q194 470 197 560 Z" fill="url(#post)"/>`;
  m += `<path d="M150 380 H230 Q236 380 234 386 Q214 398 190 398 Q166 398 146 386 Q144 380 150 380 Z" fill="url(#post)"/>`;
  m += `<rect x="150" y="379" width="80" height="3" rx="1.5" fill="#fff0b8"/>`;
  m += `<path d="M184 430 q6 8 12 0 M184 470 q6 8 12 0" stroke="#5b4526" stroke-width="2" fill="none"/>`;
  m += `<circle cx="190" cy="416" r="26" fill="${P.libraryGold}" opacity=".14" filter="url(#g3)"/>`;
  save("environments/library/main.svg", envSvg(md, m));

  // FG: edge framing
  const rf = rng(77);
  const fd = lin("fgL", [[0, "#080c1c"], [1, "#141c38"]], 0, 0, 1, 0) + blurU("h5", 4) + blurU("h30", 30) +
    rad("vig", [[0.6, "#0a0f22", 0], [1, "#0a0f22", 0.75]], 0.5, 0.5, 0.72);
  let g = `<rect ${FULL} fill="url(#vig)"/>`;
  g += `<g filter="url(#h5)"><path d="M-64 -36 H34 Q10 300 44 756 H-64 Z" fill="url(#fgL)"/>`;
  for (let y = 40; y < 760; y += 92) {
    g += `<g transform="rotate(-4 0 ${y})">${bookRow(rf, -64, 36, y, 70, 0.55).replace(/width="([\d.]+)"/g, (m0, w) => `width="${f(w * 2.4)}"`)}</g>`;
    g += `<rect x="-64" y="${y}" width="104" height="8" fill="#6d5630" opacity=".8" transform="rotate(-4 0 ${y})"/>`;
  }
  // bottom-right: soft dark corner with one golden rail
  g += `<path d="M1344 620 Q1230 640 1170 756 H1344 Z" fill="#0a0f22"/>`;
  g += `<path d="M1344 616 Q1226 638 1166 756" fill="none" stroke="${P.atticAmber}" stroke-width="10" stroke-opacity=".7"/>`;
  g += `</g>`;
  g += `<ellipse cx="1320" cy="650" rx="90" ry="50" fill="${P.libraryGold}" opacity=".12" filter="url(#h30)"/>`;
  save("environments/library/fg.svg", envSvg(fd, g));
}

/* ───────────────────────── MEADOW ───────────────────────── */
{
  const r = rng(61);
  const defs =
    lin("sky", [[0, "#111a36"], [0.4, "#1f2f5c"], [0.75, "#3d4f8e"], [1, "#6f6fb8"]], 0, 0, 0, 0.62) +
    rad("moonhalo", [[0, P.moonWhite, 0.55], [0.3, P.starSilver, 0.22], [1, P.starSilver, 0]]) +
    rad("moon", [[0, "#fff"], [0.7, P.moonWhite], [1, "#d5dff0"]], 0.4, 0.4, 0.7) +
    rad("vio", [[0, P.softViolet, 0.5], [1, P.softViolet, 0]]) +
    blurU("s40", 40);
  let b = `<rect ${FULL} fill="url(#sky)"/>`;
  b += `<ellipse cx="420" cy="400" rx="620" ry="210" fill="url(#vio)"/>`;
  b += `<ellipse cx="1050" cy="380" rx="480" ry="170" fill="url(#vio)" opacity=".7"/>`;
  b += `<path d="M-80 120 C 300 30, 620 230, 1360 70" stroke="${P.starSilver}" stroke-opacity=".12" stroke-width="80" fill="none" filter="url(#s40)"/>`;
  b += stars(r, 230, { y1: 520, max: 1.6, gold: 0.18 });
  for (let i = 0; i < 6; i++) b += sparkle(r() * 1280, r() * 300, 4 + r() * 6, P.moonWhite, 0.7);
  b += `<circle cx="1040" cy="128" r="150" fill="url(#moonhalo)"/><circle cx="1040" cy="128" r="34" fill="url(#moon)"/>`;
  b += `<ellipse cx="1030" cy="120" rx="10" ry="6" fill="${P.starSilver}" opacity=".5"/><ellipse cx="1052" cy="140" rx="7" ry="4" fill="${P.starSilver}" opacity=".45"/>`;
  save("environments/meadow/far.svg", envSvg(defs, b));

  // BACK: mountains + horizon mist
  const rb = rng(19);
  const bd =
    lin("m1", [[0, "#5a68a8"], [1, "#6f7cb8"]]) + lin("m2", [[0, "#3f4f8a"], [1, "#5c6aa6"]]) + lin("m3", [[0, "#2c3a6c"], [1, "#46568e"]]) +
    lin("mist", [[0, P.starSilver, 0], [0.5, P.starSilver, 0.75], [1, P.starSilver, 0]]) +
    blurU("n10", 10) + blurU("n30", 30) + blurU("n2", 1.2);
  const ridge = (base, amp, seed, step = 44) => {
    const rr = rng(seed);
    let d = `M-64 430`, y = base;
    let pts = [];
    for (let x = -64; x <= 1344 + step; x += step) {
      y = base - amp * (0.35 + 0.65 * Math.abs(Math.sin(x / 210 + seed))) * (0.6 + rr() * 0.5);
      pts.push([x, y]);
    }
    d += ` L${pts[0][0]} ${f(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      d += ` Q${f(x0 + step * 0.5)} ${f(y0 - 4)} ${x1} ${f(y1)}`;
    }
    return d + ` L1500 430 Z`;
  };
  let k = "";
  k += `<path d="${ridge(370, 190, 2, 64)}" fill="url(#m1)" opacity=".75" filter="url(#n2)"/>`;
  k += `<rect x="-300" y="300" width="1900" height="90" fill="url(#mist)" opacity=".35" filter="url(#n30)"/>`;
  k += `<path d="${ridge(388, 120, 5, 52)}" fill="url(#m2)" opacity=".9"/>`;
  k += `<rect x="-300" y="330" width="1900" height="80" fill="url(#mist)" opacity=".4" filter="url(#n30)"/>`;
  k += `<path d="${ridge(404, 64, 9, 38)}" fill="url(#m3)"/>`;
  // tiny far treeline
  let tl = "";
  for (let x = -64; x < 1344; x += 9 + rb() * 10) { const h = 6 + rb() * 12; tl += `<path d="M${f(x)} 408 L${f(x + 4)} ${f(408 - h)} L${f(x + 8)} 408 Z"/>`; }
  k += `<g fill="#243158" opacity=".8">${tl}</g>`;
  k += `<rect x="-300" y="352" width="1900" height="86" fill="url(#mist)" opacity=".6" filter="url(#n10)"/>`;
  k += `<g fill="${P.moonWhite}" opacity=".2" filter="url(#n30)"><ellipse cx="300" cy="398" rx="260" ry="22"/><ellipse cx="980" cy="392" rx="320" ry="24"/></g>`;
  save("environments/meadow/back.svg", envSvg(bd, k));

  // MAIN: glowing grass, flowers, mossy stone
  const rm = rng(83);
  const md =
    lin("grass", [[0, "#5f8f95"], [0.12, "#467a7c"], [0.45, "#2f5c66"], [1, "#1c3550"]]) +
    rad("gl1", [[0, "#bfe8d8", 0.5], [1, "#bfe8d8", 0]]) + rad("gl2", [[0, P.libraryGold, 0.3], [1, P.libraryGold, 0]]) +
    rad("gl3", [[0, P.softViolet, 0.32], [1, P.softViolet, 0]]) +
    rad("fh", [[0, "#fff", 0.4], [1, "#fff", 0]]) +
    lin("stone", [[0, "#9fb0c4"], [0.5, "#68788f"], [1, "#3a4866"]]) + lin("moss", [[0, "#9cc0a0"], [1, P.mossedEarth]]) +
    blurU("q2", 1.5) + blurU("q8", 8) + blurU("q20", 20);
  let edge = `M-64 404`;
  for (let x = -64; x <= 1344; x += 64) edge += ` Q${x + 32} ${f(398 + Math.sin(x / 170) * 6 - 4)} ${x + 64} ${f(402 + Math.sin((x + 64) / 170) * 5)}`;
  let m = `<path d="${edge} V756 H-64 Z" fill="url(#grass)"/>`;
  m += `<path d="${edge}" fill="none" stroke="#cfeee4" stroke-opacity=".55" stroke-width="3" filter="url(#q2)"/>`;
  m += `<rect x="-300" y="396" width="1900" height="40" fill="${P.starSilver}" opacity=".25" filter="url(#q8)"/>`;
  for (const [x, y, a, bb, id] of [[640, 520, 520, 110, "gl1"], [300, 470, 300, 60, "gl1"], [1000, 480, 340, 70, "gl1"], [820, 590, 300, 70, "gl2"], [430, 620, 260, 60, "gl3"], [1150, 640, 260, 60, "gl3"], [120, 640, 240, 60, "gl2"]])
    m += `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${bb}" fill="url(#${id})"/>`;
  for (const [y, o] of [[452, 0.16], [500, 0.12], [560, 0.1], [630, 0.08]])
    m += `<path d="M-64 ${y} Q300 ${y - 16} 640 ${y} T1344 ${y - 6}" fill="none" stroke="#d6f3e6" stroke-opacity="${o}" stroke-width="14" filter="url(#q8)"/>`;
  // grass strokes, denser + larger toward the viewer
  let blades = "", lit = "";
  for (let i = 0; i < 900; i++) {
    const t = Math.pow(rm(), 0.8);
    const y = 408 + t * 348, x = -64 + rm() * 1408;
    const h = 3 + t * 20 + rm() * 5, lean = (rm() - 0.5) * h * 0.9;
    const d = `M${f(x)} ${f(y)} q${f(lean * 0.3)} ${f(-h * 0.6)} ${f(lean)} ${f(-h)}`;
    if (rm() < 0.45) lit += `<path d="${d}"/>`; else blades += `<path d="${d}"/>`;
  }
  m += `<g fill="none" stroke="#1d3d50" stroke-opacity=".32" stroke-width="1.6" stroke-linecap="round">${blades}</g>`;
  m += `<g fill="none" stroke="#b9ead6" stroke-opacity=".5" stroke-width="1.3" stroke-linecap="round">${lit}</g>`;
  // flowers
  const flower = (x, y, s, c) => {
    let p = `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 3.4)}" fill="url(#fh)"/>`;
    for (let j = 0; j < 5; j++) { const a = j * 1.2566 - 1.57; p += `<ellipse cx="${f(x + Math.cos(a) * s)}" cy="${f(y + Math.sin(a) * s * 0.8)}" rx="${f(s * 0.72)}" ry="${f(s * 0.56)}" fill="${c}"/>`; }
    return p + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.45)}" fill="${P.libraryGold}"/>`;
  };
  for (let i = 0; i < 70; i++) {
    const t = Math.pow(rm(), 0.9), y = 420 + t * 320, x = -64 + rm() * 1408;
    const open = x > 300 && x < 1100 && y < 620;
    if (open && rm() < 0.72) continue;
    const s = 1.6 + t * 4.2;
    m += `<path d="M${f(x)} ${f(y)} v${f(s * 3)}" stroke="#2c5a5c" stroke-width="${f(s * 0.4)}"/>` + flower(x, y, s, [P.moonWhite, "#cfc6f2", "#f6e6b0", P.starSilver][(rm() * 4) | 0]);
  }
  // mossy stone, top at (170,520)
  m += `<ellipse cx="172" cy="574" rx="86" ry="14" fill="#10223c" opacity=".55" filter="url(#q8)"/>`;
  m += `<path d="M104 572 Q96 540 128 526 Q150 517 170 520 Q206 518 228 534 Q250 552 240 572 Q170 586 104 572 Z" fill="url(#stone)"/>`;
  m += `<path d="M112 544 Q122 528 146 522 Q170 517 200 521 Q224 526 234 540 Q210 534 186 536 Q168 544 146 538 Q126 538 112 544 Z" fill="url(#moss)"/>`;
  m += `<path d="M128 526 Q150 517 170 520 Q206 518 228 534" fill="none" stroke="#e2f3e4" stroke-opacity=".7" stroke-width="2"/>`;
  m += `<path d="M150 552 q14 8 30 2 M196 556 q12 6 24 -2" stroke="#2f3d5a" stroke-opacity=".5" stroke-width="2" fill="none"/>`;
  for (let i = 0; i < 16; i++) { const x = 96 + rm() * 150, h = 8 + rm() * 14; m += `<path d="M${f(x)} 578 q${f((rm() - 0.5) * 8)} ${f(-h * 0.6)} ${f((rm() - 0.5) * 12)} ${f(-h)}" stroke="#9fd6c2" stroke-opacity=".7" stroke-width="1.6" fill="none" stroke-linecap="round"/>`; }
  save("environments/meadow/main.svg", envSvg(md, m));

  // FG: blades + flowers along the bottom
  const rf = rng(101);
  const fd = lin("bl", [[0, "#3f7a7e"], [1, "#122640"]]) + lin("bl2", [[0, "#9fdcc8"], [1, "#1c3a52"]]) + blurU("w3", 1.6) + blurU("w14", 14) + rad("fh2", [[0, "#fff", 0.45], [1, "#fff", 0]]);
  let g = `<rect x="-300" y="690" width="1900" height="80" fill="#10223c" opacity=".7" filter="url(#w14)"/>`;
  let a = "", c = "", fl = "";
  for (let x = -70; x < 1350; x += 5 + rf() * 6) {
    const side = Math.min(1, Math.abs(x - 640) / 620);
    const h = (34 + rf() * 70) * (0.45 + 0.9 * side * side);
    const lean = (rf() - 0.5) * h * 0.7, w = 4 + rf() * 5;
    const d = `M${f(x - w / 2)} 760 Q${f(x + lean * 0.2)} ${f(760 - h * 0.6)} ${f(x + lean)} ${f(760 - h)} Q${f(x + lean * 0.35 + w)} ${f(760 - h * 0.5)} ${f(x + w / 2)} 760 Z`;
    if (rf() < 0.3) c += `<path d="${d}"/>`; else a += `<path d="${d}"/>`;
    if (rf() < 0.045 && h > 50) {
      const fx = x + lean, fy = 760 - h - 6, s = 4 + rf() * 3, col = [P.moonWhite, "#d8cff6", "#f6e6b0"][(rf() * 3) | 0];
      fl += `<circle cx="${f(fx)}" cy="${f(fy)}" r="${f(s * 3.6)}" fill="url(#fh2)"/>`;
      for (let j = 0; j < 5; j++) { const an = j * 1.2566; fl += `<ellipse cx="${f(fx + Math.cos(an) * s)}" cy="${f(fy + Math.sin(an) * s)}" rx="${f(s * 0.75)}" ry="${f(s * 0.6)}" fill="${col}"/>`; }
      fl += `<circle cx="${f(fx)}" cy="${f(fy)}" r="${f(s * 0.5)}" fill="${P.libraryGold}"/>`;
    }
  }
  g += `<g filter="url(#w3)"><g fill="url(#bl)">${a}</g><g fill="url(#bl2)" opacity=".85">${c}</g>${fl}</g>`;
  save("environments/meadow/fg.svg", envSvg(fd, g));

  // mist sprite 1408x320
  const rs = rng(7);
  const sd = blur("z28", 28, 60) + blur("z12", 12, 60) + lin("fadeX", [[0, "#fff", 0], [0.15, "#fff", 1], [0.85, "#fff", 1], [1, "#fff", 0]], 0, 0, 1, 0) +
    `<mask id="mk"><rect width="1408" height="320" fill="url(#fadeX)"/></mask>`;
  let s = "";
  for (let i = 0; i < 26; i++) {
    const x = 80 + rs() * 1250, y = 110 + rs() * 110, rx = 110 + rs() * 190, ry = 22 + rs() * 34;
    s += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${rs() < 0.3 ? P.moonWhite : P.starSilver}" opacity="${f(0.22 + rs() * 0.25)}"/>`;
  }
  let s2 = "";
  for (let i = 0; i < 12; i++) s2 += `<ellipse cx="${f(120 + rs() * 1170)}" cy="${f(130 + rs() * 70)}" rx="${f(80 + rs() * 120)}" ry="${f(8 + rs() * 12)}" fill="#fff" opacity="${f(0.2 + rs() * 0.2)}"/>`;
  save("environments/meadow/objects/mist.svg", spriteSvg(1408, 320, sd, `<g mask="url(#mk)"><g filter="url(#z28)">${s}</g><g filter="url(#z12)">${s2}</g></g>`));
}

/* ───────────────────────── GLOBES, ORB, BOOKS ───────────────────────── */
{
  // golden glass globe, empty centre r≈62 at (100,100)
  const gd =
    rad("aura", [[0.58, P.libraryGold, 0], [0.68, P.libraryGold, 0.55], [0.84, P.candleGold, 0.18], [1, P.candleGold, 0]]) +
    rad("glass", [[0, "#fff6d6", 0.0], [0.7, P.libraryGold, 0.05], [0.92, P.libraryGold, 0.42], [1, "#fff3c4", 0.95]]) +
    lin("rim", [[0, "#fff6d0"], [0.5, P.libraryGold], [1, P.atticAmber]]) + blur("o3", 3) + blur("o7", 7);
  let g = `<circle cx="100" cy="100" r="99" fill="url(#aura)"/>`;
  g += `<circle cx="100" cy="100" r="66" fill="url(#glass)"/>`;
  g += `<circle cx="100" cy="100" r="66" fill="none" stroke="url(#rim)" stroke-width="3.2"/>`;
  g += `<circle cx="100" cy="100" r="70.5" fill="none" stroke="${P.libraryGold}" stroke-opacity=".45" stroke-width="1"/>`;
  g += `<path d="M52 82 Q60 50 92 42" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="5" stroke-linecap="round" filter="url(#o3)"/>`;
  g += `<ellipse cx="68" cy="66" rx="7" ry="4" fill="#fff" opacity=".9" transform="rotate(-40 68 66)"/>`;
  g += `<path d="M150 118 Q142 150 112 160" fill="none" stroke="#fff3c4" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" filter="url(#o3)"/>`;
  // little gold crown + pendant so it reads as a kept treasure
  g += `<path d="M88 35 Q100 24 112 35 Q100 40 88 35 Z" fill="url(#rim)"/><circle cx="100" cy="24" r="4" fill="url(#rim)"/>`;
  g += `<path d="M90 165 Q100 174 110 165 Q100 161 90 165 Z" fill="url(#rim)"/><path d="M100 172 l4 8 l-4 8 l-4 -8 Z" fill="url(#rim)"/>`;
  for (const [x, y, s] of [[160, 46, 6], [34, 150, 5], [172, 140, 4]]) g += sparkle(x, y, s, "#fff3c4", 0.9);
  save("objects/globe-gold.svg", spriteSvg(200, 200, gd, g));

  const sd =
    rad("aura2", [[0.55, P.starSilver, 0.28], [1, P.starSilver, 0]]) +
    rad("glass2", [[0, "#5b6f9c"], [0.6, "#3a4b78"], [0.92, "#2a3860"], [1, "#9fb2d4"]], 0.42, 0.38, 0.7) +
    blur("p6", 6) + blur("p3", 2.5) + `<clipPath id="gc"><circle cx="100" cy="100" r="64"/></clipPath>`;
  let s = `<circle cx="100" cy="100" r="96" fill="url(#aura2)"/><circle cx="100" cy="100" r="66" fill="url(#glass2)"/>`;
  s += `<g clip-path="url(#gc)" filter="url(#p6)" fill="${P.starSilver}"><ellipse cx="84" cy="112" rx="44" ry="13" opacity=".5"/><ellipse cx="122" cy="92" rx="36" ry="11" opacity=".4"/><ellipse cx="100" cy="134" rx="50" ry="12" opacity=".35"/><ellipse cx="90" cy="76" rx="26" ry="8" opacity=".3"/></g>`;
  s += `<circle cx="100" cy="100" r="66" fill="none" stroke="${P.starSilver}" stroke-opacity=".8" stroke-width="2.6"/>`;
  s += `<path d="M54 82 Q62 52 92 44" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="4.5" stroke-linecap="round" filter="url(#p3)"/>`;
  s += `<path d="M88 35 Q100 25 112 35 Q100 40 88 35 Z" fill="#9fb2d4"/><circle cx="100" cy="25" r="3.6" fill="#9fb2d4"/>`;
  // three sleepy dots
  s += `<g fill="${P.moonWhite}" opacity=".7"><circle cx="86" cy="102" r="3"/><circle cx="100" cy="102" r="3"/><circle cx="114" cy="102" r="3"/></g>`;
  save("objects/globe-sleeping.svg", spriteSvg(200, 200, sd, s));

  // inner miniature 124x124: moonlit meadow with a tiny horse
  const ri = rng(3);
  const id =
    lin("isky", [[0, "#17224a"], [0.6, "#3c4c8e"], [1, "#7a76c0"]]) + lin("ihill", [[0, "#5f9a98"], [1, "#24465a"]]) +
    rad("imoon", [[0, "#fff"], [0.3, P.moonWhite, 0.9], [1, P.moonWhite, 0]]) + blur("i2", 1.5) +
    `<clipPath id="ic"><circle cx="62" cy="62" r="62"/></clipPath>`;
  let n = `<rect width="124" height="124" fill="url(#isky)"/>`;
  for (let i = 0; i < 26; i++) n += `<circle cx="${f(ri() * 124)}" cy="${f(ri() * 70)}" r="${f(0.5 + ri() * 0.8)}" fill="#fff" opacity="${f(0.5 + ri() * 0.5)}"/>`;
  n += `<circle cx="88" cy="30" r="22" fill="url(#imoon)"/><circle cx="88" cy="30" r="8.5" fill="${P.moonWhite}"/>`;
  n += `<path d="M0 78 Q22 58 44 72 Q66 54 92 70 Q110 62 124 74 V124 H0 Z" fill="#4a5a98" opacity=".8"/>`;
  n += `<rect x="0" y="72" width="124" height="14" fill="${P.starSilver}" opacity=".45" filter="url(#i2)"/>`;
  n += `<path d="M0 88 Q40 76 70 84 Q100 78 124 86 V124 H0 Z" fill="url(#ihill)"/>`;
  // three soft gold rings on the grass
  for (let k2 = 1; k2 <= 3; k2++) n += `<ellipse cx="60" cy="101" rx="${8 + k2 * 9}" ry="${2 + k2 * 2.4}" fill="none" stroke="${P.libraryGold}" stroke-opacity="${f(0.75 - k2 * 0.15)}" stroke-width="1.2"/>`;
  // tiny horse facing left
  n += `<g fill="#0e1428" transform="translate(40 70)">
    <path d="M14 14 Q12 6 18 2 Q16 -2 12 -6 L9 -6 Q4 -2 1 4 Q-1 7 2 8 Q5 8 7 6 Q9 12 12 16 Z"/>
    <ellipse cx="26" cy="17" rx="15" ry="8"/>
    <path d="M14 20 L12 31 H15 L18 22 Z M20 22 L20 31 H23 L24 23 Z M32 22 L33 31 H36 L36 22 Z M37 20 L40 31 H43 L41 19 Z"/>
    <path d="M40 13 Q48 14 47 28 Q43 22 39 18 Z"/>
    <path d="M12 -6 Q18 -4 20 6 Q22 10 18 12 Q17 4 12 -2 Z" fill="#1a2444"/>
  </g>`;
  n += `<g stroke="#bfead8" stroke-opacity=".6" stroke-width=".8">${Array.from({ length: 30 }, () => { const x = ri() * 124, y = 90 + ri() * 34; return `<path d="M${f(x)} ${f(y)} v-${f(2 + ri() * 3)}"/>`; }).join("")}</g>`;
  save("objects/globe-inner-nightrunner.svg", spriteSvg(124, 124, id, `<g clip-path="url(#ic)">${n}</g>`));

  // navy-violet orb
  const od =
    rad("oa", [[0.35, P.softViolet, 0.55], [1, P.softViolet, 0]]) +
    rad("ob", [[0, "#3a4a8c"], [0.55, "#1b2450"], [0.85, "#2a2466"], [1, P.softViolet]], 0.42, 0.38, 0.68) + blur("v2", 1.6);
  let o = `<circle cx="35" cy="35" r="34" fill="url(#oa)"/><circle cx="35" cy="35" r="19" fill="url(#ob)"/>`;
  o += `<circle cx="35" cy="35" r="19" fill="none" stroke="#b7a6ee" stroke-opacity=".8" stroke-width="1.4"/>`;
  o += `<path d="M22 30 Q25 20 34 18" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round" filter="url(#v2)"/>`;
  o += `<circle cx="40" cy="40" r="2" fill="#d9ceff" opacity=".8"/><circle cx="33" cy="44" r="1" fill="#d9ceff" opacity=".7"/>`;
  save("objects/orb-navy.svg", spriteSvg(70, 70, od, o));

  // floating books
  const book = (cover, tilt, flip) => {
    const d = rad("ba", [[0, P.libraryGold, 0.45], [1, P.libraryGold, 0]]) + lin("pg", [[0, "#fffaf0"], [1, "#d9cdb4"]]) + lin("pg2", [[0, "#efe6d2"], [1, "#fffaf0"]], 0, 0, 1, 0) + blur("bk2", 1.2);
    let s = `<ellipse cx="60" cy="42" rx="58" ry="36" fill="url(#ba)"/>`;
    s += `<g transform="rotate(${tilt} 60 42)${flip ? " translate(120 0) scale(-1 1)" : ""}">`;
    s += `<path d="M10 30 Q34 20 60 32 Q86 20 110 30 L112 62 Q86 52 60 64 Q34 52 8 62 Z" fill="${cover}"/>`;
    s += `<path d="M13 27 Q36 16 60 29 L60 60 Q36 48 12 57 Z" fill="url(#pg)"/>`;
    s += `<path d="M107 27 Q84 16 60 29 L60 60 Q84 48 108 57 Z" fill="url(#pg2)"/>`;
    s += `<path d="M14 24 Q38 12 60 27 Q82 12 106 24" fill="none" stroke="#fffdf4" stroke-width="2.2" stroke-opacity=".9"/>`;
    s += `<g stroke="${P.dustRose}" stroke-opacity=".45" stroke-width="1" fill="none"><path d="M20 34 Q38 26 54 35 M20 40 Q38 32 54 41 M20 46 Q38 38 54 47 M66 35 Q82 26 100 34 M66 41 Q82 32 100 40 M66 47 Q82 38 96 45"/></g>`;
    s += `<path d="M60 29 V62" stroke="${P.dustRose}" stroke-opacity=".5" stroke-width="1.4"/>`;
    s += `<path d="M60 62 q3 8 -1 14" stroke="${P.glowCoral}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    s += `</g>` + sparkle(104, 14, 5, "#fff3c4", 0.9) + sparkle(16, 70, 3.5, "#fff3c4", 0.7);
    return spriteSvg(120, 80, d, s);
  };
  save("objects/book-float-a.svg", book("#3e5a86", -8, false));
  save("objects/book-float-b.svg", book("#6b4f6e", 10, true));
}
