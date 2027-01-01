// Temporary waking-world illustrations: attic, bedroom, their objects, journal.
// node tools/art/env-waking.mjs
import { P, envSvg, spriteSvg, save, rng } from "./lib.mjs";

/* ---------- shared helpers ---------- */
const f = (n) => Math.round(n * 10) / 10;
const ENVBOX = `filterUnits="userSpaceOnUse" x="-64" y="-36" width="1408" height="792"`;
const blur = (id, sd, box = `x="-30%" y="-30%" width="160%" height="160%"`) =>
  `<filter id="${id}" ${box}><feGaussianBlur stdDeviation="${sd}"/></filter>`;
/** Adds painterly grain to whatever the group paints (one feTurbulence). */
const grain = (id, freq, a, rgb = "0.16 0.10 0.08", box = ENVBOX, seed = 4) =>
  `<filter id="${id}" ${box}><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}" result="n"/>` +
  `<feColorMatrix in="n" type="matrix" values="0 0 0 0 ${rgb.split(" ")[0]}  0 0 0 0 ${rgb.split(" ")[1]}  0 0 0 0 ${rgb.split(" ")[2]}  ${a} ${a} ${a} 0 ${-a * 0.9}" result="g"/>` +
  `<feComposite in="g" in2="SourceAlpha" operator="in" result="gi"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gi"/></feMerge></filter>`;
const lin = (id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, units = "") =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${units}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</linearGradient>`;
const rad = (id, stops, cx = 0.5, cy = 0.5, r = 0.5, units = "") =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" ${units}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;
const USER = `gradientUnits="userSpaceOnUse"`;
const mix = (a, b, t) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const WOOD = ["#7B4A25", "#86532B", "#6F4221", "#8E5A30", "#764720", "#80502A"];
const NIGHT = P.midnight;

/** A row/column of planks with tone variation and seams. */
function planks(r, x0, y0, x1, y1, size, vertical, tones = WOOD, seam = "#2A1A14") {
  let s = "";
  if (vertical) {
    for (let x = x0; x < x1;) {
      const w = size * (0.8 + r() * 0.45), c = tones[(r() * tones.length) | 0];
      s += `<rect x="${f(x)}" y="${y0}" width="${f(w + 1)}" height="${y1 - y0}" fill="${c}"/>`;
      s += `<rect x="${f(x)}" y="${y0}" width="2.2" height="${y1 - y0}" fill="${seam}" opacity=".55"/>`;
      s += `<rect x="${f(x + 2.2)}" y="${y0}" width="2" height="${y1 - y0}" fill="#E3B95C" opacity=".10"/>`;
      if (r() > 0.55) { const ky = y0 + r() * (y1 - y0); s += `<ellipse cx="${f(x + w * (0.3 + r() * 0.4))}" cy="${f(ky)}" rx="${f(3 + r() * 4)}" ry="${f(6 + r() * 7)}" fill="#3A2216" opacity=".35"/>`; }
      x += w;
    }
  } else {
    for (let y = y0; y < y1;) {
      const h = size * (0.8 + r() * 0.45), c = tones[(r() * tones.length) | 0];
      s += `<rect x="${x0}" y="${f(y)}" width="${x1 - x0}" height="${f(h + 1)}" fill="${c}"/>`;
      s += `<rect x="${x0}" y="${f(y)}" width="${x1 - x0}" height="2" fill="${seam}" opacity=".5"/>`;
      y += h;
    }
  }
  return s;
}
/** Row of book spines standing on a shelf whose top is at y. */
function books(r, x0, x1, y, hMin, hMax, palette) {
  let s = "";
  for (let x = x0; x < x1 - 8;) {
    const w = 9 + r() * 13, h = hMin + r() * (hMax - hMin), c = palette[(r() * palette.length) | 0];
    const lean = r() > 0.86 ? (r() - 0.5) * 16 : 0;
    s += `<g transform="rotate(${f(lean)} ${f(x + w / 2)} ${y})"><rect x="${f(x)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" rx="1.6" fill="${c}"/>` +
      `<rect x="${f(x)}" y="${f(y - h)}" width="${f(w * 0.3)}" height="${f(h)}" rx="1.6" fill="#fff" opacity=".10"/>` +
      `<rect x="${f(x + 1.5)}" y="${f(y - h * 0.8)}" width="${f(w - 3)}" height="2" fill="${P.candleGold}" opacity=".55"/>` +
      `<rect x="${f(x + 1.5)}" y="${f(y - h * 0.25)}" width="${f(w - 3)}" height="1.6" fill="${P.candleGold}" opacity=".4"/></g>`;
    x += w + 0.6;
  }
  return s;
}
const BOOKC = ["#6B2E26", "#3F4F6B", "#5A5A3A", "#7A5230", "#4A3550", "#2F4A4A", "#8A3B2C", "#58402C"];
/** Ivory paper with pencil content; returns a group. */
function paper(x, y, w, h, rot, inner, tone = P.memoryIvory) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="2" y="3" width="${w}" height="${h}" fill="${NIGHT}" opacity=".35" rx="2"/>` +
    `<rect width="${w}" height="${h}" fill="${tone}" rx="1.5"/><rect width="${w}" height="${h}" fill="#B98A4E" opacity=".18" rx="1.5"/>` +
    `<g fill="none" stroke="#5B4636" stroke-width="1.3" stroke-linecap="round" opacity=".8">${inner}</g>` +
    `<circle cx="${w / 2}" cy="5" r="3" fill="#8A5A2E"/><circle cx="${w / 2 - 0.8}" cy="4.2" r="1.2" fill="${P.candleGold}"/></g>`;
}
function spiralStairs(cx, baseY, n, rx, rise, fade = true) {
  let s = `<path d="M${cx} ${baseY + 6}V${baseY - n * rise - (fade ? 0 : 6)}" ${fade ? `stroke-dasharray="3 0"` : ""} opacity=".7"/>`;
  let prev = null;
  for (let i = 0; i < n; i++) {
    const a = i * 0.62, y = baseY - i * rise, x = cx + Math.cos(a) * rx, yy = y + Math.sin(a) * rx * 0.3;
    const o = fade ? Math.max(0.06, 1 - i / n) : 1;
    s += `<path d="M${cx} ${f(y)}L${f(x)} ${f(yy)}" opacity="${f(o)}"/>`;
    if (prev) s += `<path d="M${f(prev[0])} ${f(prev[1])}L${f(x)} ${f(yy)}" opacity="${f(o * 0.8)}"/>`;
    if (i % 2 === 0) s += `<path d="M${f(x)} ${f(yy)}v${-rise * 2.2}" opacity="${f(o * 0.5)}"/>`;
    prev = [x, yy];
  }
  return s;
}
const rings6 = (cx, cy, r0, dr) => Array.from({ length: 6 }, (_, i) => `<circle cx="${cx}" cy="${cy}" r="${f(r0 + i * dr)}"/>`).join("");
const cloud = (x, y, s, c = "#fff", o = 0.85) =>
  `<g opacity="${o}" fill="${c}"><ellipse cx="${x}" cy="${y}" rx="${46 * s}" ry="${15 * s}"/><ellipse cx="${x - 18 * s}" cy="${y - 9 * s}" rx="${22 * s}" ry="${14 * s}"/><ellipse cx="${x + 14 * s}" cy="${y - 13 * s}" rx="${26 * s}" ry="${17 * s}"/></g>`;

/** Round window frame with spokes, drawn over a transparent hole. */
function windowFrame(cx, cy, r, c1, c2, c3) {
  let s = `<circle cx="${cx}" cy="${cy}" r="${r + 15}" fill="none" stroke="${NIGHT}" stroke-width="34" opacity=".35" filter="url(#b8)"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r + 12}" fill="none" stroke="${c1}" stroke-width="26"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r + 21}" fill="none" stroke="${c2}" stroke-width="5"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="none" stroke="${c3}" stroke-width="5" opacity=".9"/>`;
  s += `<path d="M${cx - r - 22} ${cy}A${r + 22} ${r + 22} 0 0 1 ${cx} ${cy - r - 22}" fill="none" stroke="${P.libraryGold}" stroke-width="3" opacity=".45"/>`;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4 + 0.13, dx = Math.cos(a) * (r + 2), dy = Math.sin(a) * (r + 2);
    s += `<path d="M${f(cx - dx)} ${f(cy - dy)}L${f(cx + dx)} ${f(cy + dy)}" stroke="${c1}" stroke-width="8" stroke-linecap="round"/>`;
    s += `<path d="M${f(cx - dx)} ${f(cy - dy - 1.5)}L${f(cx + dx)} ${f(cy + dy - 1.5)}" stroke="${c3}" stroke-width="2" opacity=".6"/>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="15" fill="${c1}"/><circle cx="${cx}" cy="${cy}" r="8" fill="${c2}"/><circle cx="${cx - 3}" cy="${cy - 3}" r="3" fill="${c3}" opacity=".8"/>`;
  return s;
}

/* =====================================================================
   ATTIC
   ===================================================================== */
function atticFar() {
  const r = rng(11);
  const defs = lin("sky", [[0, "#7FB2DC"], [0.55, "#BFDDEC"], [1, "#F6E3B4"]]) + blur("b6", 6) + blur("b2", 2) +
    rad("sun", [[0, "#FFF6D0", 0.95], [1, "#FFF6D0", 0]]);
  let b = `<rect x="-64" y="-36" width="1408" height="792" fill="url(#sky)"/>`;
  b += `<circle cx="820" cy="150" r="170" fill="url(#sun)"/>`;
  b += `<g filter="url(#b2)">${cloud(860, 190, 1.1)}${cloud(985, 150, 0.8)}${cloud(790, 262, 0.7, "#fff", 0.7)}${cloud(1010, 250, 0.9, "#FFF3D6", 0.8)}</g>`;
  // distant hills + treetops
  b += `<path d="M700 330Q800 290 900 318T1100 300V420H700Z" fill="#9DB89A" opacity=".8" filter="url(#b2)"/>`;
  let trees = "";
  for (let i = 0; i < 46; i++) {
    const x = 740 + r() * 330, y = 305 + r() * 60, s = 18 + r() * 24;
    trees += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s)}" fill="${mix("#4F7A4A", "#C9B24E", r() * 0.6)}" opacity=".95"/>`;
  }
  b += `<g filter="url(#b2)">${trees}</g>`;
  for (let i = 0; i < 26; i++) b += `<circle cx="${f(760 + r() * 290)}" cy="${f(292 + r() * 50)}" r="${f(5 + r() * 8)}" fill="#F4E08A" opacity="${f(0.25 + r() * 0.3)}"/>`;
  b += `<rect x="740" y="80" width="330" height="320" fill="#FFF1C4" opacity=".14"/>`;
  return envSvg(defs, b);
}

function atticBack() {
  const r = rng(23);
  const defs = grain("gr", "0.9 0.02", 0.36, "0.13 0.07 0.04", ENVBOX, 7) + blur("b8", 8) + blur("b3", 3) + blur("b30", 30, ENVBOX) + blur("b60", 60, ENVBOX) +
    `<mask id="hole" maskUnits="userSpaceOnUse" x="-64" y="-36" width="1408" height="792"><rect x="-64" y="-36" width="1408" height="792" fill="#fff"/><circle cx="900" cy="235" r="118" fill="#000"/></mask>` +
    rad("warm", [[0, "#FFD98A", 0.75], [0.45, "#E9A64E", 0.28], [1, "#E9A64E", 0]], 900, 250, 430, USER) +
    rad("lamp", [[0, "#FFC769", 0.55], [1, "#FFC769", 0]], 130, 350, 260, USER) +
    lin("shade", [[0, NIGHT, 0.72], [0.35, NIGHT, 0.25], [0.7, NIGHT, 0.08], [1, NIGHT, 0.5]]) +
    lin("beam", [["0", "#9A6334"], ["0.5", "#6E4222"], ["1", "#3E2616"]]) +
    lin("sideL", [[0, NIGHT, 0.75], [1, NIGHT, 0]], 0, 0, 1, 0) + lin("sideR", [[0, NIGHT, 0], [1, NIGHT, 0.6]], 0, 0, 1, 0);
  let w = "";
  // gable back wall: vertical planks
  w += planks(r, -64, -36, 1344, 580, 50, true);
  // ceiling slopes: left big, right small (planks follow the slope)
  const slope = (pts, ang, cxr, cyr, x0, x1, tones) =>
    `<clipPath id="cl${x0 | 0}"><polygon points="${pts}"/></clipPath><g clip-path="url(#cl${x0 | 0})"><g transform="rotate(${ang} ${cxr} ${cyr})">${planks(r, x0 - 300, -500, x1 + 300, 900, 44, false, tones)}</g><polygon points="${pts}" fill="${NIGHT}" opacity=".38"/></g>`;
  const dark = WOOD.map((c) => mix(c, "#2A1C1C", 0.3));
  w += slope("-64,-36 716,-36 -64,307", -23.7, 326, 135, -64, 716, dark);
  w += slope("1344,-36 1086,-36 1344,98", 27.4, 1215, 31, 1086, 1344, dark);
  // warm light + cool corners on the wall
  w += `<rect x="-64" y="-36" width="1408" height="792" fill="url(#shade)"/>`;
  w += `<rect x="-64" y="-36" width="420" height="792" fill="url(#sideL)"/><rect x="1060" y="-36" width="284" height="792" fill="url(#sideR)"/>`;
  w += `<rect x="-64" y="-36" width="1408" height="792" fill="url(#warm)"/><rect x="-64" y="-36" width="1408" height="792" fill="url(#lamp)"/>`;

  // rafters along slopes + tie beam + posts
  const beam = (x1, y1, x2, y2, t) => {
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * t / 2, ny = Math.cos(a) * t / 2;
    return `<polygon points="${f(x1 + nx)},${f(y1 + ny)} ${f(x2 + nx)},${f(y2 + ny)} ${f(x2 - nx)},${f(y2 - ny)} ${f(x1 - nx)},${f(y1 - ny)}" fill="${NIGHT}" opacity=".45" transform="translate(0 12)" filter="url(#b8)"/>` +
      `<polygon points="${f(x1 + nx)},${f(y1 + ny)} ${f(x2 + nx)},${f(y2 + ny)} ${f(x2 - nx)},${f(y2 - ny)} ${f(x1 - nx)},${f(y1 - ny)}" fill="#6A3F20"/>` +
      `<polygon points="${f(x1 + nx)},${f(y1 + ny)} ${f(x2 + nx)},${f(y2 + ny)} ${f(x2 + nx * 0.4)},${f(y2 + ny * 0.4)} ${f(x1 + nx * 0.4)},${f(y1 + ny * 0.4)}" fill="#2E1C14" opacity=".55"/>` +
      `<polygon points="${f(x1 - nx)},${f(y1 - ny)} ${f(x2 - nx)},${f(y2 - ny)} ${f(x2 - nx * 0.55)},${f(y2 - ny * 0.55)} ${f(x1 - nx * 0.55)},${f(y1 - ny * 0.55)}" fill="#D29A54" opacity=".5"/>`;
  };
  let beams = "";
  beams += beam(-80, 314, 730, -42, 34);
  beams += beam(-80, 150, 350, -42, 24) + beam(-80, 40, 90, -42, 20);
  beams += beam(1075, -42, 1360, 106, 30);
  beams += beam(716, -60, 716, 86, 26) + beam(1086, -60, 1086, 60, 22);
  beams += beam(-80, 6, 1360, 6, 38);
  // wall studs (subtle vertical posts)
  beams += `<g opacity=".8">${beam(30, 260, 30, 580, 22)}${beam(520, 52, 520, 580, 20)}${beam(1280, 70, 1280, 580, 22)}</g>`;
  w += beams;

  // ---- things on the wall (masked with it so nothing crosses the glass)
  let d = "";
  // shelf with books on the left
  const shelf = (x0, x1, y) =>
    `<rect x="${x0}" y="${y + 6}" width="${x1 - x0}" height="20" fill="${NIGHT}" opacity=".45" filter="url(#b8)"/>` +
    `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="11" rx="2" fill="#8E5A30"/><rect x="${x0}" y="${y}" width="${x1 - x0}" height="3" fill="#E0AC62" opacity=".7"/>` +
    `<path d="M${x0 + 18} ${y + 11}l0 22l22 -22z M${x1 - 18} ${y + 11}l0 22l-22 -22z" fill="#5C371D"/>`;
  d += shelf(170, 492, 300) + books(r, 182, 392, 300, 44, 74, BOOKC);
  // lying books + jar + rolled maps at the end of the shelf
  d += `<g><rect x="398" y="288" width="78" height="12" rx="2" fill="#3F4F6B"/><rect x="404" y="277" width="66" height="11" rx="2" fill="#7A5230"/><rect x="410" y="268" width="54" height="9" rx="2" fill="#6B2E26"/>` +
    `<rect x="398" y="290" width="78" height="2" fill="${P.memoryIvory}" opacity=".5"/><rect x="404" y="279" width="66" height="2" fill="${P.memoryIvory}" opacity=".5"/></g>`;
  d += shelf(60, 330, 214).replace(/M78[^"]+/, "M0 0") ;
  d += books(r, 150, 250, 214, 30, 46, BOOKC);
  d += `<g transform="translate(262 214)"><rect x="0" y="-40" width="30" height="40" rx="7" fill="${P.starSilver}" opacity=".35"/><rect x="3" y="-36" width="6" height="30" rx="3" fill="#fff" opacity=".4"/><rect x="2" y="-46" width="26" height="8" rx="3" fill="#8A5A2E"/>` +
    `<path d="M292 -2" /></g>`;
  // rolled maps leaning in a basket under the shelf
  let rolls = "";
  for (let i = 0; i < 5; i++) {
    const x = 432 + i * 15, a = -14 + i * 7;
    rolls += `<g transform="rotate(${a} ${x} 520)"><rect x="${x - 7}" y="392" width="14" height="128" rx="7" fill="${mix(P.memoryIvory, "#B98A4E", 0.25 + (i % 2) * 0.2)}"/><rect x="${x - 7}" y="392" width="5" height="128" rx="3" fill="#fff" opacity=".25"/><ellipse cx="${x}" cy="393" rx="7" ry="3.4" fill="#A87C48"/><ellipse cx="${x}" cy="393" rx="3" ry="1.4" fill="#5A3A20"/></g>`;
  }
  d += rolls + `<path d="M408 468h92l-9 66h-74z" fill="#6B4426"/><path d="M408 468h92l-2 12h-88z" fill="#9A6A3A"/><path d="M414 490h80M417 510h74" stroke="#4A2E1A" stroke-width="3" opacity=".6"/>`;
  // big folded map pinned in the middle
  const mapInner = `<path d="M12 40Q50 20 84 44T160 36M20 96Q60 70 100 92T168 84M30 18L30 120M78 10L78 126M126 14L126 124" opacity=".45"/><path d="M40 70Q70 50 92 66Q112 80 140 60" stroke-dasharray="4 5" stroke="#8A3B2C" stroke-width="1.8"/><circle cx="140" cy="60" r="5" stroke="#8A3B2C"/><path d="M150 100l10 -14l10 14M36 104l8 -12l8 12" />`;
  d += paper(548, 196, 186, 136, -3, mapInner);
  d += `<path d="M610 194l-4 138M670 192l-3 138" stroke="#7A5B3A" stroke-width="1.5" opacity=".35"/>`;
  // hanging tin star + small frame
  d += `<path d="M770 6V92" stroke="#3A2618" stroke-width="2"/><path d="M770 92l7 16 17 2 -13 12 4 17 -15 -9 -15 9 4 -17 -13 -12 17 -2z" fill="#B9823F"/><path d="M770 92l7 16 17 2 -13 12 -11 -6z" fill="#E7BE72" opacity=".7"/>`;
  // father's pinned sketches on the right wall (x 1090..1260, y 120..420)
  d += paper(1128, 124, 84, 128, -3, spiralStairs(42, 110, 15, 27, 6.4));
  d += paper(1222, 138, 58, 66, 5, rings6(29, 34, 4, 4.2) + `<path d="M8 60h30" opacity=".5"/>`);
  d += paper(1214, 218, 66, 100, -3, `<path d="M33 14l-12 24h24zM23 38v46h20v-46M16 84h34M28 54h10v12h-10zM33 14v-8" /><path d="M8 92q24 -7 52 0" opacity=".5"/>`);
  d += paper(1128, 266, 76, 66, 3, `<path d="M8 46Q24 18 40 36T70 22" /><path d="M12 54h36M12 59h48" opacity=".5"/><circle cx="54" cy="16" r="8"/><path d="M54 4v24M42 16h24" opacity=".6"/>`);
  d += paper(1136, 346, 128, 70, -2, `<path d="M10 52Q30 30 52 44T92 30T120 40" stroke-dasharray="5 4"/><path d="M14 16h50M14 22h36M14 28h44" opacity=".5"/><path d="M96 12l6 12 12 2 -9 8 3 12 -12 -7 -12 7 3 -12 -9 -8 12 -2z" opacity=".7"/>`);
  // cobweb hint & wall glow near window
  d += `<path d="M1000 110Q1040 120 1060 90M1010 128Q1044 136 1074 112M1024 96L1060 150" stroke="#FFF3D6" stroke-width="1" fill="none" opacity=".3"/>`;

  let b = `<g mask="url(#hole)"><g filter="url(#gr)">${w}</g>${d}` +
    `<rect x="-64" y="500" width="1408" height="90" fill="${NIGHT}" opacity=".5" filter="url(#b30)"/>` +
    `<circle cx="900" cy="235" r="175" fill="#FFE2A0" opacity=".22" filter="url(#b30)"/></g>`;
  b += windowFrame(900, 235, 118, "#6F4324", "#A56C38", "#E2B270");
  b += `<circle cx="900" cy="235" r="118" fill="#FFF0C4" opacity=".10"/>`;
  return envSvg(defs, b);
}

function atticMain() {
  const r = rng(31);
  const defs = grain("gr", "0.03 0.55", 0.45, "0.12 0.06 0.03", ENVBOX, 3) + blur("b8", 8) + blur("b4", 4) + blur("b16", 16, ENVBOX) + blur("b30", 30, ENVBOX) +
    lin("floor", [[0, "#5A3820"], [0.25, "#8A5A30"], [1, "#9C6A3A"]], 0, 520, 0, 756, USER) +
    rad("pool", [[0, "#FFD27A", 0.55], [1, "#FFD27A", 0]], 740, 618, 250, USER + ` gradientTransform="translate(0 390) scale(1 .37)"`) +
    rad("lant", [[0, "#FFF3C0", 1], [0.35, "#FFC35A", 0.8], [1, "#FFB040", 0]]) +
    lin("deskTop", [[0, "#A9743F"], [1, "#7E4F29"]]) + lin("deskFront", [[0, "#6B4122"], [1, "#4A2C18"]]) +
    lin("trunk", [[0, "#7A4C28"], [1, "#4B2D19"]]) + lin("brass", [[0, "#E8C574"], [1, "#9A6A2C"]]) +
    lin("rugfade", [[0, "#000", 0.35], [1, "#000", 0]]);
  let fl = `<rect x="-64" y="520" width="1408" height="236" fill="url(#floor)"/>`;
  // floorboards converge to a vanishing point
  const vp = [640, 250];
  for (let i = -16; i <= 34; i++) {
    const xb = -300 + i * 72 + (r() - 0.5) * 8, t = (520 - vp[1]) / (756 - vp[1]);
    const xt = vp[0] + (xb - vp[0]) * t, xb2 = xb + 72, xt2 = vp[0] + (xb2 - vp[0]) * t;
    const c = WOOD[(r() * WOOD.length) | 0];
    fl += `<polygon points="${f(xt)},520 ${f(xt2)},520 ${f(xb2)},756 ${f(xb)},756" fill="${c}" opacity=".55"/>`;
    fl += `<path d="M${f(xt)} 520L${f(xb)} 756" stroke="#2A1710" stroke-width="2.4" opacity=".6"/><path d="M${f(xt + 1.5)} 520L${f(xb + 3)} 756" stroke="#E3B95C" stroke-width="1.2" opacity=".18"/>`;
    const n = 1 + ((r() * 2) | 0);
    for (let k = 0; k < n; k++) { const yy = 540 + r() * 200, tt = (yy - vp[1]) / (756 - vp[1]); const xa = vp[0] + (xb - vp[0]) * tt, xc = vp[0] + (xb2 - vp[0]) * tt; fl += `<path d="M${f(xa)} ${f(yy)}H${f(xc)}" stroke="#2A1710" stroke-width="2" opacity=".45"/>`; }
  }
  fl += `<rect x="-64" y="520" width="1408" height="60" fill="${NIGHT}" opacity=".5" filter="url(#b16)"/>`;
  let b = `<g filter="url(#gr)">${fl}</g>`;

  // worn rug (perspective quad) with border + motifs
  const rq = (x0, x1, yt, yb, sk) => `${x0 + sk},${yt} ${x1 - sk * 0.6},${yt} ${x1 + sk * 0.5},${yb} ${x0 - sk},${yb}`;
  let rug = `<polygon points="${rq(200, 690, 598, 756, 62)}" fill="${NIGHT}" opacity=".4" transform="translate(0 6)" filter="url(#b8)"/>`;
  rug += `<polygon points="${rq(200, 690, 598, 756, 62)}" fill="#6E2A22"/>`;
  rug += `<polygon points="${rq(222, 668, 606, 756, 60)}" fill="none" stroke="#C99A52" stroke-width="5" opacity=".75"/>`;
  rug += `<polygon points="${rq(246, 644, 616, 756, 58)}" fill="#3C3F62" opacity=".8"/>`;
  rug += `<polygon points="${rq(262, 628, 622, 756, 56)}" fill="#7C3128"/>`;
  for (let i = 0; i < 6; i++) { const x = 300 + i * 58, y = 668; rug += `<path d="M${x} ${y - 16}l20 16l-20 16l-20 -16z" fill="${i % 2 ? "#C99A52" : "#3C3F62"}" opacity=".75"/><path d="M${x} ${y - 7}l9 7l-9 7l-9 -7z" fill="${P.memoryIvory}" opacity=".6"/>`; }
  for (let i = 0; i < 30; i++) rug += `<path d="M${f(265 + i * 14)} 598v-7" stroke="#D8C49A" stroke-width="2" opacity=".6"/>`;
  rug += `<polygon points="${rq(200, 690, 598, 756, 62)}" fill="url(#rugfade)"/>`;
  b += rug;

  // sun pool on the floor
  b += `<rect x="380" y="520" width="700" height="236" fill="url(#pool)"/>`;

  // ---- stacked trunks at the back centre (x 560..745, bottoms ~536)
  const trunk = (x, y, w, h, tone = 0) => {
    let s = `<ellipse cx="${x + w / 2}" cy="${y + h + 4}" rx="${w * 0.58}" ry="11" fill="${NIGHT}" opacity=".5" filter="url(#b8)"/>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="url(#trunk)"/>`;
    if (tone) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#33405E" opacity=".35"/>`;
    s += `<rect x="${x}" y="${y}" width="${w}" height="${f(h * 0.3)}" rx="6" fill="#B07A42" opacity=".35"/><path d="M${x} ${f(y + h * 0.32)}H${x + w}" stroke="#2C1A10" stroke-width="2.5" opacity=".7"/>`;
    for (const px of [0.16, 0.84]) s += `<rect x="${f(x + w * px - 6)}" y="${y}" width="12" height="${h}" fill="#3A2416" opacity=".75"/><rect x="${f(x + w * px - 6)}" y="${y}" width="3" height="${h}" fill="#C99A52" opacity=".4"/>`;
    for (const [cx, cy] of [[x + 7, y + 7], [x + w - 7, y + 7], [x + 7, y + h - 7], [x + w - 7, y + h - 7]]) s += `<circle cx="${cx}" cy="${cy}" r="6" fill="url(#brass)" opacity=".9"/>`;
    s += `<rect x="${f(x + w / 2 - 9)}" y="${f(y + h * 0.32 - 8)}" width="18" height="20" rx="3" fill="url(#brass)"/><circle cx="${f(x + w / 2)}" cy="${f(y + h * 0.32 + 3)}" r="2.4" fill="#2C1A10"/>`;
    return s;
  };
  b += `<g transform="translate(-66 0)">` + trunk(560, 456, 170, 80) + trunk(580, 396, 130, 60, 1);
  // folded quilts on top
  b += `<g><rect x="590" y="376" width="110" height="22" rx="9" fill="#7C3128"/><rect x="594" y="360" width="102" height="20" rx="9" fill="#3F4F6B"/><rect x="600" y="346" width="90" height="18" rx="8" fill="#B98A4E"/>` +
    `<path d="M600 355h90M594 370h102M590 387h110" stroke="${P.memoryIvory}" stroke-width="2" stroke-dasharray="3 7" opacity=".5"/><rect x="600" y="346" width="90" height="6" rx="3" fill="#fff" opacity=".18"/></g>`;
  b += `</g>`;

  // ---- desk (top y≈430, x 90..400), stool, lantern at (130,360)
  let desk = `<ellipse cx="250" cy="612" rx="215" ry="22" fill="${NIGHT}" opacity=".55" filter="url(#b8)"/>`;
  desk += `<rect x="92" y="446" width="20" height="166" fill="#4A2C18"/><rect x="386" y="446" width="20" height="166" fill="#573520"/><rect x="386" y="446" width="6" height="166" fill="#C99A52" opacity=".35"/>`;
  desk += `<rect x="118" y="452" width="16" height="118" fill="#2E1C14"/><rect x="362" y="452" width="16" height="118" fill="#2E1C14"/>`;
  desk += `<rect x="112" y="470" width="274" height="110" fill="#1C1420" opacity=".6"/>`;
  desk += `<rect x="78" y="442" width="342" height="34" rx="3" fill="url(#deskFront)"/><rect x="200" y="448" width="104" height="22" rx="3" fill="#3A2416" opacity=".6"/><circle cx="252" cy="459" r="5" fill="url(#brass)"/>`;
  desk += `<polygon points="100,416 402,416 424,444 74,444" fill="url(#deskTop)"/><polygon points="100,416 402,416 406,421 96,421" fill="#E7BE72" opacity=".45"/><rect x="74" y="442" width="350" height="5" fill="#D9A45C" opacity=".6"/>`;
  // desk clutter: books right, jar, inkwell
  desk += `<g><rect x="322" y="420" width="70" height="12" rx="2" fill="#6B2E26"/><rect x="328" y="409" width="60" height="11" rx="2" fill="#3F4F6B"/><rect x="322" y="422" width="70" height="2" fill="${P.memoryIvory}" opacity=".5"/>` +
    `<rect x="340" y="378" width="26" height="32" rx="6" fill="${P.starSilver}" opacity=".35"/><rect x="343" y="382" width="5" height="24" rx="2" fill="#fff" opacity=".45"/><path d="M348 380l-6 -26M353 380l2 -30M358 380l9 -24" stroke="#8A6A3A" stroke-width="2.4" stroke-linecap="round"/>` +
    `<rect x="176" y="414" width="18" height="14" rx="3" fill="#2B2B3A"/><rect x="179" y="410" width="12" height="5" rx="2" fill="#555"/></g>`;
  // lantern
  desk += `<circle cx="130" cy="360" r="120" fill="url(#lant)" opacity=".5"/>`;
  desk += `<g><ellipse cx="130" cy="424" rx="30" ry="6" fill="#2A1A12"/><rect x="104" y="398" width="52" height="24" rx="5" fill="#4B3220"/><rect x="104" y="398" width="52" height="6" rx="3" fill="#C99A52" opacity=".6"/>` +
    `<path d="M108 398Q102 360 114 330H146Q158 360 152 398Z" fill="#FFE7A6" opacity=".55"/><path d="M108 398Q102 360 114 330H146Q158 360 152 398Z" fill="none" stroke="#5A3A22" stroke-width="3"/>` +
    `<path d="M130 386Q120 368 130 350Q140 368 130 386Z" fill="#FFF6D2"/><path d="M130 386Q124 372 130 360Q136 372 130 386Z" fill="#FFB347"/>` +
    `<rect x="112" y="320" width="36" height="12" rx="4" fill="#4B3220"/><path d="M106 398V336M154 398V336" stroke="#5A3A22" stroke-width="2.5"/>` +
    `<path d="M112 322Q130 282 148 322" fill="none" stroke="#3A2618" stroke-width="3.5"/><circle cx="130" cy="360" r="34" fill="url(#lant)" opacity=".8"/></g>`;
  // stool tucked under
  desk += `<g><rect x="196" y="526" width="96" height="12" rx="5" fill="#8A5A30"/><rect x="196" y="526" width="96" height="4" rx="2" fill="#E0AC62" opacity=".5"/><path d="M206 538l-8 66M282 538l8 66M244 538v62" stroke="#573520" stroke-width="9" stroke-linecap="round"/><path d="M204 574h80" stroke="#573520" stroke-width="6"/></g>`;
  b += desk;

  // ---- right side: crate (top at 1110,560), rolled maps, book stack, barrel
  let rt = `<ellipse cx="1150" cy="652" rx="190" ry="20" fill="${NIGHT}" opacity=".55" filter="url(#b8)"/>`;
  // barrel behind
  rt += `<g><rect x="1210" y="430" width="110" height="140" rx="22" fill="#5E3A20"/><rect x="1210" y="430" width="30" height="140" rx="14" fill="#9A6A3A" opacity=".35"/><rect x="1206" y="452" width="118" height="9" fill="#3A3A44"/><rect x="1206" y="536" width="118" height="9" fill="#3A3A44"/><ellipse cx="1265" cy="432" rx="55" ry="9" fill="#7B4A25"/></g>`;
  // crate
  rt += `<polygon points="1046,572 1174,572 1180,656 1040,656" fill="#6E4424"/><path d="M1046 600H1176M1044 628H1178" stroke="#33200F" stroke-width="3" opacity=".7"/><path d="M1076 572l-3 84M1144 572l3 84" stroke="#33200F" stroke-width="3" opacity=".5"/>` +
    `<polygon points="1056,548 1164,548 1176,574 1044,574" fill="#A06E3C"/><polygon points="1056,548 1164,548 1166,552 1054,552" fill="#F0C884" opacity=".5"/><path d="M1092 548l-6 26M1128 548l6 26" stroke="#5A371C" stroke-width="2" opacity=".6"/>` +
    `<polygon points="1046,572 1080,572 1074,656 1040,656" fill="#E7BE72" opacity=".12"/>`;
  // leaning rolled maps
  for (let i = 0; i < 3; i++) { const x = 1000 + i * 16; rt += `<g transform="rotate(${-20 + i * 6} ${x} 650)"><rect x="${x - 8}" y="540" width="16" height="112" rx="8" fill="${mix(P.memoryIvory, "#B98A4E", 0.3 + i * 0.1)}"/><rect x="${x - 8}" y="540" width="5" height="112" rx="3" fill="#fff" opacity=".25"/><ellipse cx="${x}" cy="541" rx="8" ry="3.6" fill="#A87C48"/></g>`; }
  // book stack
  rt += `<g><rect x="1196" y="636" width="120" height="22" rx="3" fill="#3F4F6B"/><rect x="1202" y="616" width="108" height="20" rx="3" fill="#6B2E26"/><rect x="1192" y="598" width="116" height="18" rx="3" fill="#5A5A3A"/><rect x="1206" y="582" width="92" height="16" rx="3" fill="#7A5230"/>` +
    `<rect x="1196" y="640" width="120" height="3" fill="${P.memoryIvory}" opacity=".5"/><rect x="1202" y="620" width="108" height="3" fill="${P.memoryIvory}" opacity=".5"/><rect x="1192" y="602" width="116" height="3" fill="${P.memoryIvory}" opacity=".5"/><rect x="1206" y="582" width="92" height="4" rx="2" fill="#E7BE72" opacity=".4"/></g>`;
  b += rt;
  // gentle vignette on the floor edges
  b += `<rect x="-64" y="700" width="1408" height="60" fill="${NIGHT}" opacity=".35" filter="url(#b16)"/>`;
  return envSvg(defs, b);
}

function atticLight() {
  const r = rng(5);
  const defs = blur("b14", 14, ENVBOX) + blur("b5", 5, ENVBOX) + blur("b1", 1.2) +
    lin("bm", [[0, "#FFE7A8", 0.42], [0.6, "#FFD27A", 0.2], [1, "#FFC860", 0.05]], 900, 235, 740, 615, USER) +
    rad("pool", [[0, "#FFE2A0", 0.4], [1, "#FFE2A0", 0]]);
  // beam direction window(900,235) -> floor(740,615)
  const W0 = [799, 192], W1 = [1001, 278], F0 = [611, 560], F1 = [869, 670];
  const at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let b = `<polygon points="${W0} ${W1} ${F1} ${F0}" fill="url(#bm)" filter="url(#b14)"/>`;
  const shafts = [[0.04, 0.2], [0.27, 0.45], [0.52, 0.66], [0.72, 0.95]];
  for (const [t0, t1] of shafts) {
    const a = at(W0, W1, t0), c = at(W0, W1, t1), d = at(F0, F1, t1 + 0.02), e = at(F0, F1, t0 - 0.02);
    b += `<polygon points="${a.map(f)} ${c.map(f)} ${d.map(f)} ${e.map(f)}" fill="url(#bm)" opacity=".7" filter="url(#b5)"/>`;
  }
  b += `<ellipse cx="740" cy="618" rx="170" ry="52" fill="url(#pool)"/>`;
  let motes = "";
  for (let i = 0; i < 70; i++) {
    const t = r(), u = r(), p = at(at(W0, W1, u), at(F0, F1, u), t);
    motes += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(0.8 + r() * 1.8)}" fill="#FFF1C4" opacity="${f(0.25 + r() * 0.5)}"/>`;
  }
  b += `<g filter="url(#b1)">${motes}</g>`;
  return envSvg(defs, b);
}

function atticFg() {
  const defs = blur("b4", 4, ENVBOX) + blur("b12", 12, ENVBOX) +
    lin("dk", [[0, "#3A2418"], [1, "#1B1A2B"]]) + rad("ball", [[0, "#F5EBD8"], [1, "#B9A586"]], 0.35, 0.35, 0.7);
  let b = "";
  // top-left rafter
  b += `<g filter="url(#b4)"><polygon points="-64,-36 230,-36 -64,140" fill="url(#dk)"/><polygon points="230,-36 252,-36 -64,156 -64,140" fill="#C98A3D" opacity=".55"/></g>`;
  // top-right dark corner
  b += `<g filter="url(#b4)"><polygon points="1344,-36 1180,-36 1344,60" fill="url(#dk)" opacity=".95"/></g>`;
  // bottom-left chair back
  b += `<g filter="url(#b4)" transform="rotate(-6 40 700)"><rect x="-70" y="560" width="22" height="240" rx="8" fill="#2A1B1E"/><rect x="96" y="548" width="24" height="240" rx="8" fill="#33211C"/><rect x="-70" y="556" width="190" height="30" rx="12" fill="#3A2418"/><rect x="-60" y="556" width="170" height="7" rx="3" fill="#C98A3D" opacity=".5"/>` +
    `<rect x="-20" y="586" width="12" height="120" fill="#2A1B1E"/><rect x="26" y="586" width="12" height="120" fill="#2A1B1E"/><rect x="70" y="586" width="12" height="120" fill="#2A1B1E"/><rect x="-70" y="702" width="200" height="26" rx="8" fill="#33211C"/></g>`;
  // bottom-right glove + ball + books
  b += `<g filter="url(#b4)"><rect x="1190" y="716" width="180" height="46" rx="4" fill="#25203A"/><rect x="1190" y="716" width="180" height="6" fill="#C7D4E5" opacity=".25"/>` +
    `<path d="M1216 722Q1190 680 1222 652Q1236 628 1262 640Q1286 622 1306 646Q1340 650 1344 690V730H1230Z" fill="#6B3F22"/><path d="M1222 652Q1236 628 1262 640Q1286 622 1306 646" fill="none" stroke="#C98A3D" stroke-width="4" opacity=".6"/>` +
    `<path d="M1240 700Q1270 668 1316 690" fill="none" stroke="#3A2418" stroke-width="6"/><circle cx="1284" cy="694" r="27" fill="url(#ball)"/><path d="M1266 680Q1284 694 1270 714M1300 674Q1288 694 1304 712" fill="none" stroke="#A3201F" stroke-width="2.4" opacity=".8"/></g>`;
  // soft vignette bands
  b += `<rect x="-64" y="-36" width="1408" height="40" fill="${NIGHT}" opacity=".5" filter="url(#b12)"/><rect x="-64" y="730" width="1408" height="40" fill="${NIGHT}" opacity=".5" filter="url(#b12)"/>`;
  return envSvg(defs, b);
}

/* =====================================================================
   BEDROOM
   ===================================================================== */
function branch(col, leaf, leaf2, r) {
  let s = `<path d="M370 300Q450 268 540 276T700 262" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round"/>`;
  s += `<path d="M372 297Q450 265 540 273T700 259" fill="none" stroke="#fff" stroke-width="2" opacity=".18"/>`;
  s += `<path d="M430 282Q420 250 396 236M598 272Q612 246 640 236M520 277Q528 300 552 312" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round"/>`;
  const spots = [[396, 236], [410, 246], [640, 236], [626, 244], [552, 312], [540, 300], [384, 292], [690, 258], [612, 256], [420, 262], [650, 250]];
  for (const [x, y] of spots) { const a = r() * 360; s += `<ellipse cx="${x}" cy="${y}" rx="13" ry="6" transform="rotate(${f(a)} ${x} ${y})" fill="${r() > 0.5 ? leaf : leaf2}"/>`; }
  return s;
}
function bedroomFarDay() {
  const r = rng(41);
  const defs = lin("sky", [[0, "#8FC1E6"], [0.6, "#CFE6F1"], [1, "#FBE6C2"]]) + blur("b2", 2) + blur("b5", 5) + rad("sun", [[0, "#FFF7D8", 0.9], [1, "#FFF7D8", 0]]);
  let b = `<rect x="-64" y="-36" width="1408" height="792" fill="url(#sky)"/><circle cx="470" cy="160" r="150" fill="url(#sun)"/>`;
  b += `<g filter="url(#b2)">${cloud(560, 170, 0.9)}${cloud(450, 214, 0.6, "#fff", 0.7)}${cloud(610, 232, 0.55, "#FFF3D6", 0.7)}</g>`;
  b += `<path d="M360 340Q440 312 520 330T700 318V420H360Z" fill="#A9C2A0" filter="url(#b2)"/>`;
  let t = "";
  for (let i = 0; i < 30; i++) t += `<circle cx="${f(380 + r() * 290)}" cy="${f(338 + r() * 40)}" r="${f(14 + r() * 16)}" fill="${mix("#5E8A58", "#A9B85C", r() * 0.6)}"/>`;
  b += `<g filter="url(#b2)">${t}</g>`;
  // rooftops hint
  b += `<path d="M560 332l34 -22l34 22v30h-68z" fill="#B98A6E" opacity=".7"/><path d="M556 334l38 -25l38 25" fill="none" stroke="#8E5A4A" stroke-width="4" opacity=".7"/>`;
  b += branch("#5B4030", "#6F9A5A", "#9DB86A", r);
  return envSvg(defs, b);
}
function bedroomFarNight() {
  const r = rng(43);
  const defs = lin("sky", [[0, "#101A33"], [0.6, "#25365E"], [1, "#4A5A8C"]]) + blur("b2", 2) + blur("b10", 10) + rad("mg", [[0, "#F2F5F7", 0.7], [0.4, "#C7D4E5", 0.25], [1, "#C7D4E5", 0]]) +
    rad("moon", [[0, "#FFFFFF"], [0.8, "#E6ECF3"], [1, "#C7D4E5"]], 0.4, 0.4, 0.7);
  let b = `<rect x="-64" y="-36" width="1408" height="792" fill="url(#sky)"/>`;
  for (let i = 0; i < 90; i++) { const x = 380 + r() * 290, y = 100 + r() * 240; b += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.6 + r() * 1.5)}" fill="#F2F5F7" opacity="${f(0.4 + r() * 0.6)}"/>`; }
  b += `<circle cx="560" cy="190" r="120" fill="url(#mg)"/><circle cx="560" cy="190" r="40" fill="url(#moon)"/><circle cx="548" cy="180" r="8" fill="#C7D4E5" opacity=".5"/><circle cx="572" cy="202" r="5" fill="#C7D4E5" opacity=".45"/><circle cx="566" cy="174" r="3.5" fill="#C7D4E5" opacity=".4"/>`;
  b += `<path d="M360 340Q440 312 520 330T700 318V420H360Z" fill="#1B2744"/>`;
  let t = "";
  for (let i = 0; i < 30; i++) t += `<circle cx="${f(380 + r() * 290)}" cy="${f(340 + r() * 40)}" r="${f(14 + r() * 16)}" fill="#16213C"/>`;
  b += `<g filter="url(#b2)">${t}</g><path d="M560 332l34 -22l34 22v30h-68z" fill="#1E2A44"/><rect x="584" y="336" width="10" height="12" fill="#E3B95C" opacity=".8"/>`;
  b += branch("#141D33", "#1D2B4A", "#24345A", r);
  b += `<path d="M372 297Q450 265 540 273T700 259" fill="none" stroke="#C7D4E5" stroke-width="1.6" opacity=".45"/>`;
  return envSvg(defs, b);
}

function miniPhoto(x, y, w, h, rot, inner, frame = "#7A5230") {
  return `<g transform="translate(${x} ${y}) rotate(${rot} ${w / 2} ${h / 2})"><rect x="3" y="5" width="${w}" height="${h}" rx="3" fill="${NIGHT}" opacity=".3" filter="url(#b3)"/>` +
    `<rect width="${w}" height="${h}" rx="3" fill="${frame}"/><rect width="${w}" height="4" rx="2" fill="#fff" opacity=".25"/><rect x="7" y="7" width="${w - 14}" height="${h - 14}" fill="${P.memoryIvory}"/>` +
    `<svg x="10" y="10" width="${w - 20}" height="${h - 20}" viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice">${inner}</svg></g>`;
}
function bedroomBack() {
  const r = rng(53);
  const defs = grain("gr", "0.7", 0.35, "0.25 0.27 0.25", ENVBOX, 9) + blur("b3", 3) + blur("b8", 8) + blur("b30", 30, ENVBOX) +
    `<mask id="hole" maskUnits="userSpaceOnUse" x="-64" y="-36" width="1408" height="792"><rect x="-64" y="-36" width="1408" height="792" fill="#fff"/><circle cx="520" cy="230" r="112" fill="#000"/></mask>` +
    lin("wall", [[0, "#A9B9B4"], [0.7, "#B9C4B6"], [1, "#A6B09E"]]) + lin("wains", [[0, "#E9E2D2"], [1, "#CFC4AC"]]) +
    rad("wglow", [[0, "#FFF2CC", 0.7], [1, "#FFF6DA", 0]], 520, 240, 380, USER) +
    lin("cornL", [[0, NIGHT, 0.4], [1, NIGHT, 0]], 0, 0, 1, 0) + lin("cornR", [[0, NIGHT, 0], [1, NIGHT, 0.35]], 0, 0, 1, 0) + lin("top", [[0, NIGHT, 0.35], [1, NIGHT, 0]]);
  let w = `<rect x="-64" y="-36" width="1408" height="640" fill="url(#wall)"/>`;
  // faint star/stripe wallpaper
  for (let i = 0; i < 70; i++) { const x = -40 + r() * 1370, y = -20 + r() * 440, s = 3 + r() * 3; w += `<path d="M${f(x)} ${f(y - s)}l${f(s * 0.3)} ${f(s * 0.7)}l${f(s * 0.7)} ${f(s * 0.3)}l${f(-s * 0.7)} ${f(s * 0.3)}l${f(-s * 0.3)} ${f(s * 0.7)}l${f(-s * 0.3)} ${f(-s * 0.7)}l${f(-s * 0.7)} ${f(-s * 0.3)}l${f(s * 0.7)} ${f(-s * 0.3)}z" fill="#F2F5F7" opacity=".28"/>`; }
  // wainscot
  w += `<rect x="-64" y="452" width="1408" height="150" fill="url(#wains)"/><rect x="-64" y="446" width="1408" height="12" rx="3" fill="#F4EEDF"/><rect x="-64" y="458" width="1408" height="5" fill="#8E8670" opacity=".4"/>`;
  for (let x = -64; x < 1344; x += 58) w += `<rect x="${x}" y="463" width="2" height="130" fill="#9A917A" opacity=".4"/><rect x="${x + 2}" y="463" width="2" height="130" fill="#fff" opacity=".35"/>`;
  w += `<rect x="-64" y="574" width="1408" height="26" fill="#EFE8D6"/><rect x="-64" y="574" width="1408" height="3" fill="#8E8670" opacity=".45"/>`;
  w += `<rect x="-64" y="-36" width="1408" height="792" fill="url(#wglow)"/><rect x="-64" y="-36" width="300" height="792" fill="url(#cornL)"/><rect x="1040" y="-36" width="304" height="792" fill="url(#cornR)"/><rect x="-64" y="-36" width="1408" height="170" fill="url(#top)"/>`;
  let d = "";
  // light patch cast by the round window onto the wall (left, soft)
  d += `<ellipse cx="300" cy="420" rx="120" ry="40" fill="#FFF3CF" opacity=".0"/>`;
  // pennant string across the top-left
  d += `<path d="M-64 12Q150 62 380 24" fill="none" stroke="#6B5A48" stroke-width="2"/>`;
  const pc = [P.capRed, P.dreamBlue, P.candleGold, P.mossedEarth, P.glowCoral, P.dreamBlue, P.capRed];
  for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7.4, x = -40 + t * 420, y = 12 + Math.sin(t * Math.PI) * 33 - t * 4; d += `<path d="M${f(x - 15)} ${f(y)}h30l-15 34z" fill="${pc[i]}" opacity=".85"/>`; }
  // family photographs above the bed (x 820..1200, y 90..330) — places, hands, backs
  const field = `<rect width="100" height="80" fill="#BFDDEC"/><rect y="46" width="100" height="34" fill="#7FA870"/><path d="M50 52l22 12l-22 12l-22 -12z" fill="#D8B98A"/><circle cx="50" cy="64" r="3" fill="#fff"/><circle cx="80" cy="16" r="8" fill="#FFF1C4"/>`;
  const hands = `<rect width="100" height="80" fill="#E9D3B0"/><path d="M0 52Q30 34 56 44Q66 48 60 56Q40 62 0 70Z" fill="#6E452D"/><path d="M100 40Q78 36 62 46Q56 52 64 56Q84 58 100 56Z" fill="#8A5A3C"/><path d="M56 44q8 -4 12 4" fill="none" stroke="#5a3a26" stroke-width="2"/>`;
  const backs = `<rect width="100" height="80" fill="#F6D9A8"/><rect y="56" width="100" height="24" fill="#8FA070"/><circle cx="84" cy="22" r="12" fill="#FFF1C4"/>` +
    `<path d="M34 80V44q0 -10 9 -10t9 10V80Z" fill="#3A3F52"/><circle cx="43" cy="26" r="8" fill="#4A3124"/><path d="M34 24q9 -10 18 0v-2q-9 -9 -18 0z" fill="${P.capRed}"/>` +
    `<path d="M58 80V60q0 -7 6 -7t6 7V80Z" fill="#E8E1D4"/><circle cx="64" cy="47" r="6" fill="#3A261C"/><path d="M52 52l8 8" stroke="#4A3124" stroke-width="3" stroke-linecap="round"/>`;
  const house = `<rect width="100" height="80" fill="#CFE6F1"/><rect y="58" width="100" height="22" fill="#8FA870"/><path d="M28 58V36l22 -16l22 16v22z" fill="#E8D9B8"/><path d="M22 38l28 -21l28 21" fill="none" stroke="#8E5A4A" stroke-width="6"/><rect x="44" y="42" width="12" height="16" fill="#7A5230"/><circle cx="50" cy="28" r="4" fill="#7FA6C4"/>`;
  const mount = `<rect width="100" height="80" fill="#F2C9A0"/><path d="M0 80L30 30l18 24l14 -16l38 42z" fill="#6E7FA6"/><path d="M30 30l8 12l-6 2l-8 -4z" fill="#fff" opacity=".8"/><circle cx="76" cy="20" r="9" fill="#FFF6DA"/>`;
  const capHook = `<rect width="100" height="80" fill="#D9CDB4"/><path d="M50 8v14" stroke="#6B5A48" stroke-width="3"/><path d="M26 52q2 -30 26 -30t24 30z" fill="${P.capRed}"/><path d="M20 54q30 -8 64 2q-6 10 -34 8t-30 -10z" fill="#7E1817"/><text x="50" y="46" font-family="Georgia, serif" font-weight="bold" font-size="13" text-anchor="middle" fill="${P.candleGold}">RYF</text>`;
  const kite = `<rect width="100" height="80" fill="#BFDDEC"/><path d="M60 14l16 18l-16 24l-16 -24z" fill="${P.glowCoral}"/><path d="M60 14v42M44 32h32" stroke="#fff" stroke-width="1.5" opacity=".7"/><path d="M60 56q-10 10 -2 18t-8 6" fill="none" stroke="#6B5A48" stroke-width="1.5"/><rect y="70" width="100" height="10" fill="#8FA870"/>`;
  d += miniPhoto(836, 104, 120, 96, -2, field, "#7A5230");
  d += miniPhoto(972, 96, 100, 124, 1.5, backs, "#E9E2D2");
  d += miniPhoto(1090, 108, 104, 86, 2, mount, "#4A5A78");
  d += miniPhoto(850, 218, 92, 104, 2, capHook, "#E9E2D2");
  d += miniPhoto(958, 236, 118, 90, -1.5, hands, "#8A5A30");
  d += miniPhoto(1092, 210, 100, 112, -2, house, "#6B4A32");
  d += miniPhoto(700, 120, 84, 72, 3, kite, "#E9E2D2");
  // little wall shelf with a trophy, far left high
  d += `<rect x="20" y="180" width="70" height="8" rx="2" fill="#F4EEDF"/><rect x="20" y="188" width="70" height="4" fill="#8E8670" opacity=".4"/><path d="M44 180v-10h-6q-4 -14 0 -22h28q4 8 0 22h-6v10z" fill="${P.candleGold}"/><rect x="38" y="148" width="6" height="22" fill="#fff" opacity=".3"/>`;

  let b = `<g mask="url(#hole)"><g filter="url(#gr)">${w}</g>${d}<circle cx="520" cy="230" r="170" fill="#FFF3CF" opacity=".25" filter="url(#b30)"/></g>`;
  b += windowFrame(520, 230, 112, "#E4DCC8", "#F6F1E4", "#FFFFFF");
  // sill
  b += `<path d="M392 352h256l10 14h-276z" fill="#F4EEDF"/><path d="M382 366h276v7h-276z" fill="#B5AB93"/>`;
  b += `<circle cx="520" cy="230" r="112" fill="#FFF6DA" opacity=".08"/>`;
  return envSvg(defs, b);
}

function bedroomMain() {
  const r = rng(61);
  const defs = grain("gr", "0.03 0.6", 0.4, "0.2 0.13 0.08", ENVBOX, 5) + blur("b8", 8) + blur("b4", 4) + blur("b16", 16, ENVBOX) +
    lin("floor", [[0, "#8E6A48"], [0.3, "#B48A5E"], [1, "#C39A6C"]], 0, 560, 0, 756, USER) +
    lin("oak", [[0, "#A97A4A"], [1, "#7A5230"]]) + lin("oakD", [[0, "#7A5230"], [1, "#573820"]]) +
    lin("matt", [[0, "#F6F1E6"], [1, "#D8CFBD"]]) + lin("quilt", [[0, "#5C7FB4"], [1, "#3A5688"]]) +
    lin("shadeG", [[0, "#F5DFA6"], [1, "#E9C374"]]) + rad("lampG", [[0, "#FFF0C0", 0.8], [1, "#FFF0C0", 0]]) +
    lin("pil", [[0, "#FFFFFF"], [1, "#D9DDE6"]]) + rad("ball", [[0, "#FBF5E8"], [1, "#C9B896"]], 0.35, 0.35, 0.7) +
    rad("sunpatch", [[0, "#FFF1C4", 0.5], [1, "#FFF1C4", 0]]) + lin("white", [[0, "#F4EEDF"], [1, "#CFC6B0"]]);
  let fl = `<rect x="-64" y="560" width="1408" height="196" fill="url(#floor)"/>`;
  const vp = [600, 260];
  for (let i = -16; i <= 34; i++) {
    const xb = -300 + i * 76 + (r() - 0.5) * 8, t = (560 - vp[1]) / (756 - vp[1]);
    const xt = vp[0] + (xb - vp[0]) * t, xb2 = xb + 76, xt2 = vp[0] + (xb2 - vp[0]) * t;
    fl += `<polygon points="${f(xt)},560 ${f(xt2)},560 ${f(xb2)},756 ${f(xb)},756" fill="${["#B58A5C", "#A87C50", "#C29868", "#AE8356"][(r() * 4) | 0]}" opacity=".6"/>`;
    fl += `<path d="M${f(xt)} 560L${f(xb)} 756" stroke="#5A3D26" stroke-width="2" opacity=".55"/>`;
    const yy = 575 + r() * 170, tt = (yy - vp[1]) / (756 - vp[1]);
    fl += `<path d="M${f(vp[0] + (xb - vp[0]) * tt)} ${f(yy)}H${f(vp[0] + (xb2 - vp[0]) * tt)}" stroke="#5A3D26" stroke-width="1.8" opacity=".45"/>`;
  }
  fl += `<rect x="-64" y="560" width="1408" height="40" fill="${NIGHT}" opacity=".35" filter="url(#b16)"/>`;
  let b = `<g filter="url(#gr)">${fl}</g>`;
  // window light on the floor
  b += `<ellipse cx="470" cy="660" rx="230" ry="60" fill="url(#sunpatch)"/>`;
  // round braided rug
  b += `<ellipse cx="430" cy="664" rx="236" ry="58" fill="${NIGHT}" opacity=".3" filter="url(#b8)"/>`;
  const ringsC = ["#3F5F8F", "#E8E1D4", "#5C7FB4", "#E3B95C", "#3F5F8F", "#E8E1D4", "#8CA3C4"];
  ringsC.forEach((c, i) => { b += `<ellipse cx="430" cy="660" rx="${230 - i * 30}" ry="${56 - i * 7.3}" fill="${c}"/>`; });
  b += `<ellipse cx="430" cy="660" rx="230" ry="56" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 9" opacity=".35"/>`;

  // ---- low shelf on the left (x 110..340, top y≈480) with glove + ball
  let sh = `<ellipse cx="225" cy="630" rx="140" ry="14" fill="${NIGHT}" opacity=".4" filter="url(#b8)"/>`;
  sh += `<rect x="110" y="480" width="230" height="148" rx="4" fill="url(#white)"/><rect x="104" y="474" width="242" height="12" rx="3" fill="#FBF7EC"/><rect x="104" y="486" width="242" height="4" fill="#8E8670" opacity=".4"/>`;
  sh += `<rect x="122" y="498" width="100" height="56" fill="#3D4A5E"/><rect x="228" y="498" width="100" height="56" fill="#3D4A5E"/><rect x="122" y="564" width="206" height="54" fill="#3D4A5E"/>`;
  sh += books(r, 126, 220, 554, 30, 48, ["#C96A4A", "#4A6FA5", "#E3B95C", "#73806B", "#8C78C9", "#E9947A"]);
  sh += `<g><rect x="236" y="528" width="40" height="26" rx="4" fill="${P.glowCoral}"/><circle cx="246" cy="554" r="6" fill="#2B2B3A"/><circle cx="268" cy="554" r="6" fill="#2B2B3A"/><rect x="244" y="518" width="20" height="12" rx="3" fill="#F2D27A"/>` +
    `<path d="M300 554v-34l-10 12zM300 520l12 14l-12 4z" fill="${P.softViolet}"/></g>`;
  sh += books(r, 128, 250, 618, 28, 46, ["#4A6FA5", "#E9947A", "#73806B", "#E3B95C", "#A3201F", "#8C78C9"]);
  sh += `<rect x="262" y="590" width="58" height="28" rx="5" fill="#B98A4E"/><path d="M262 600h58" stroke="#7A5230" stroke-width="2"/><circle cx="276" cy="588" r="9" fill="${P.dreamBlue}"/><circle cx="296" cy="586" r="7" fill="${P.candleGold}"/>`;
  // glove + ball on top
  sh += `<g><ellipse cx="200" cy="476" rx="60" ry="6" fill="${NIGHT}" opacity=".35" filter="url(#b4)"/>` +
    `<path d="M150 474Q132 444 156 424Q160 400 180 408Q194 392 208 408Q226 402 230 424Q248 440 236 474Z" fill="#8A5630"/>` +
    `<path d="M156 424Q160 400 180 408Q194 392 208 408Q226 402 230 424" fill="none" stroke="#C99A62" stroke-width="3" opacity=".7"/>` +
    `<path d="M180 410v30M208 410v28M166 444Q192 430 226 442" fill="none" stroke="#5E3A20" stroke-width="3" stroke-linecap="round"/><path d="M164 458Q194 446 230 458" fill="none" stroke="#5E3A20" stroke-width="2" stroke-dasharray="3 4"/>` +
    `<ellipse cx="290" cy="476" rx="24" ry="4" fill="${NIGHT}" opacity=".35" filter="url(#b4)"/><circle cx="290" cy="454" r="22" fill="url(#ball)"/><path d="M274 442Q290 454 278 472M304 438Q294 454 306 470" fill="none" stroke="#A3201F" stroke-width="2"/>` +
    `<path d="M283 452q5 -5 8 0t7 -1" fill="none" stroke="#2F56B0" stroke-width="2" stroke-linecap="round"/></g>`;
  b += sh;

  // ---- bedside table (top y≈470, x 610..760) + lamp (shade centre 655,395)
  let tb = `<ellipse cx="686" cy="628" rx="96" ry="12" fill="${NIGHT}" opacity=".4" filter="url(#b8)"/>`;
  tb += `<rect x="624" y="600" width="12" height="28" fill="#573820"/><rect x="736" y="600" width="12" height="28" fill="#573820"/>`;
  tb += `<rect x="618" y="480" width="136" height="124" rx="4" fill="url(#oakD)"/><rect x="628" y="492" width="116" height="44" rx="4" fill="#8E623A"/><rect x="628" y="546" width="116" height="48" rx="4" fill="#8E623A"/>` +
    `<circle cx="686" cy="514" r="6" fill="${P.candleGold}"/><circle cx="686" cy="570" r="6" fill="${P.candleGold}"/><rect x="628" y="492" width="116" height="4" fill="#fff" opacity=".2"/><rect x="628" y="546" width="116" height="4" fill="#fff" opacity=".2"/>`;
  tb += `<rect x="606" y="469" width="160" height="13" rx="4" fill="url(#oak)"/><rect x="606" y="469" width="160" height="4" rx="2" fill="#E9C99A" opacity=".7"/>`;
  tb += `<circle cx="655" cy="395" r="90" fill="url(#lampG)" opacity=".55"/>`;
  tb += `<ellipse cx="655" cy="468" rx="24" ry="6" fill="#4A5A78"/><path d="M645 466q-4 -20 10 -24q14 4 10 24z" fill="#5C7FB4"/><rect x="652" y="420" width="6" height="26" fill="#C9A15A"/>` +
    `<path d="M630 366h50l16 58h-82z" fill="url(#shadeG)"/><path d="M630 366h50l3 10h-56z" fill="#fff" opacity=".35"/><path d="M614 424h82" stroke="#C9A15A" stroke-width="3"/><ellipse cx="655" cy="400" rx="26" ry="20" fill="#FFF8DC" opacity=".55" filter="url(#b8)"/>`;
  b += tb;

  // ---- bed (hotspot x 760..1230, y 400..640), headboard at right
  let bed = `<ellipse cx="1000" cy="640" rx="260" ry="16" fill="${NIGHT}" opacity=".45" filter="url(#b8)"/>`;
  bed += `<rect x="780" y="590" width="440" height="40" fill="#20253A" opacity=".75"/>`;
  // headboard
  bed += `<path d="M1188 636V352Q1188 318 1218 318Q1246 318 1246 352V636Z" fill="url(#oakD)"/><path d="M1196 352Q1196 328 1218 328Q1238 328 1238 352V560H1196Z" fill="#8E623A"/><path d="M1196 352Q1196 328 1218 328" fill="none" stroke="#E9C99A" stroke-width="3" opacity=".6"/><circle cx="1217" cy="372" r="10" fill="none" stroke="#573820" stroke-width="3" opacity=".6"/>`;
  // footboard
  bed += `<path d="M758 636V456Q758 436 774 436Q790 436 790 456V636Z" fill="url(#oak)"/><rect x="760" y="444" width="6" height="186" rx="3" fill="#fff" opacity=".2"/>`;
  // rail + mattress
  bed += `<rect x="784" y="540" width="410" height="42" rx="6" fill="url(#oakD)"/><rect x="784" y="540" width="410" height="5" fill="#E9C99A" opacity=".45"/>`;
  bed += `<rect x="786" y="474" width="408" height="72" rx="16" fill="url(#matt)"/><path d="M790 520H1190" stroke="#B5AB93" stroke-width="2" opacity=".6"/>`;
  // pillow near (1090,450)
  bed += `<ellipse cx="1104" cy="478" rx="82" ry="10" fill="${NIGHT}" opacity=".18"/><path d="M1026 474Q1020 432 1060 430Q1110 420 1160 432Q1190 438 1182 476Q1100 486 1026 474Z" fill="url(#pil)"/><path d="M1040 446Q1100 432 1168 446" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/><path d="M1050 468q40 6 100 0" fill="none" stroke="#AEB7C6" stroke-width="2" opacity=".6"/>`;
  // quilt: covers the foot half and drapes over the side
  let q = `<path d="M786 486Q790 462 830 464L1004 466Q1024 470 1022 492L1030 598Q980 616 900 606Q830 618 790 600Z" fill="url(#quilt)"/>`;
  q += `<clipPath id="qc"><path d="M786 486Q790 462 830 464L1004 466Q1024 470 1022 492L1030 598Q980 616 900 606Q830 618 790 600Z"/></clipPath><g clip-path="url(#qc)">`;
  const qc = ["#4A6FA5", "#6E8FC2", "#3A5688", "#8C78C9", "#5C7FB4"];
  for (let gx = 0; gx < 6; gx++) for (let gy = 0; gy < 4; gy++) {
    const x = 786 + gx * 42, y = 462 + gy * 40;
    q += `<rect x="${x}" y="${y}" width="42" height="40" fill="${qc[(gx * 3 + gy * 2) % qc.length]}" opacity=".9"/>`;
    if ((gx + gy) % 3 === 0) q += `<path d="M${x + 21} ${y + 10}l3 7l7 1l-5 5l1 7l-6 -4l-6 4l1 -7l-5 -5l7 -1z" fill="${P.libraryGold}" opacity=".85"/>`;
  }
  q += `<path d="M786 502h240M790 542h240M792 582h240M828 462v150M870 462v150M912 462v150M954 462v150M996 462v150" stroke="#E8E1D4" stroke-width="1.5" stroke-dasharray="4 5" opacity=".45"/>`;
  q += `<path d="M786 470h240v12H786z" fill="#fff" opacity=".18"/><path d="M786 560Q900 590 1030 566V620H786Z" fill="${NIGHT}" opacity=".25"/></g>`;
  q += `<path d="M1004 466Q1024 470 1022 492" fill="none" stroke="#E8E1D4" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;
  bed += q;
  b += bed;
  b += `<rect x="-64" y="712" width="1408" height="50" fill="${NIGHT}" opacity=".25" filter="url(#b16)"/>`;
  return envSvg(defs, b);
}

function bedroomFg() {
  const defs = blur("b4", 4, ENVBOX) + blur("b12", 12, ENVBOX) + lin("cur", [[0, "#6E86A8"], [1, "#3A4C74"]], 0, 0, 1, 0) + lin("chest", [[0, "#5A4636"], [1, "#2B2638"]]);
  let b = "";
  // left curtain edge
  b += `<g filter="url(#b4)"><path d="M-64 -36H34Q8 200 42 420Q20 600 52 756H-64Z" fill="url(#cur)"/><path d="M-30 -36Q-44 300 -18 756M6 -36Q-14 300 18 756" fill="none" stroke="#1E2A44" stroke-width="6" opacity=".35"/><path d="M30 -36Q6 200 38 420Q18 600 48 756" fill="none" stroke="#C7D4E5" stroke-width="3" opacity=".4"/></g>`;
  // bottom-left toy chest corner with bat handle
  b += `<g filter="url(#b4)"><path d="M-64 668H150Q166 668 166 684V756H-64Z" fill="url(#chest)"/><rect x="-64" y="668" width="226" height="8" rx="3" fill="#E3B95C" opacity=".35"/><rect x="96" y="690" width="26" height="30" rx="4" fill="#C9A15A" opacity=".6"/><path d="M60 672L118 560" stroke="#B98A4E" stroke-width="13" stroke-linecap="round"/><circle cx="120" cy="556" r="10" fill="#9A6E3A"/></g>`;
  // bottom-right soft blanket fold
  b += `<g filter="url(#b4)"><path d="M1344 650Q1260 640 1214 690Q1180 720 1172 756H1344Z" fill="#33466F"/><path d="M1344 660Q1270 652 1228 696" fill="none" stroke="#C7D4E5" stroke-width="3" opacity=".35"/><path d="M1300 700l4 9l9 1l-7 6l2 9l-8 -5l-8 5l2 -9l-7 -6l9 -1z" fill="#F2D27A" opacity=".5"/></g>`;
  b += `<rect x="-64" y="-36" width="1408" height="34" fill="${NIGHT}" opacity=".35" filter="url(#b12)"/><rect x="-64" y="734" width="1408" height="34" fill="${NIGHT}" opacity=".35" filter="url(#b12)"/>`;
  return envSvg(defs, b);
}

/* =====================================================================
   OBJECT SPRITES
   ===================================================================== */
const SBOX = (w, h) => `filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"`;
function boxParts(oy) {
  // body of the chest: front face y oy..oy+115, x 22..278
  let s = `<rect x="22" y="${oy}" width="256" height="115" rx="7" fill="url(#bw)"/>`;
  s += `<path d="M22 ${oy + 40}H278M22 ${oy + 78}H278" stroke="#2C1A10" stroke-width="2.5" opacity=".6"/><path d="M22 ${oy + 42.5}H278M22 ${oy + 80.5}H278" stroke="#E3B95C" stroke-width="1.2" opacity=".2"/>`;
  for (const x of [52, 236]) s += `<rect x="${x}" y="${oy}" width="14" height="115" fill="#3A2416" opacity=".85"/><rect x="${x}" y="${oy}" width="4" height="115" fill="#D9A85C" opacity=".45"/>` +
    [12, 58, 102].map((d) => `<circle cx="${x + 7}" cy="${oy + d}" r="3" fill="url(#br)"/>`).join("");
  for (const [x, y, sx, sy] of [[22, oy, 1, 1], [278, oy, -1, 1], [22, oy + 115, 1, -1], [278, oy + 115, -1, -1]])
    s += `<path d="M0 6q0 -6 6 -6h20q-2 12 -11 15t-15 11z" transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="#B98A3A"/>`;
  s += `<rect x="22" y="${oy}" width="256" height="115" rx="7" fill="url(#bsh)"/>`;
  return s;
}
const boxDefs = (w, h) => grain("gr", "0.02 0.5", 0.5, "0.12 0.06 0.03", SBOX(w, h), 2) + blur("b6", 6) + blur("b12", 12) + blur("b3", 3) +
  lin("bw", [[0, "#8A5A30"], [1, "#5A3820"]]) + lin("bl", [[0, "#A06E3C"], [1, "#6E4424"]]) + lin("br", [[0, "#F0D084"], [1, "#9A6A2C"]]) +
  lin("bsh", [[0, "#1E2A44", 0], [0.7, "#1E2A44", 0.12], [1, "#1E2A44", 0.4]]) + rad("glow", [[0, "#FFF3C0", 0.95], [0.4, "#FFD27A", 0.5], [1, "#FFC35A", 0]]) +
  lin("inl", [[0, "#3A2416"], [1, "#6E4424"]]);
const latch = (cx, cy) => `<path d="M${cx - 17} ${cy - 14}h34v22q0 12 -17 16q-17 -4 -17 -16z" fill="url(#br)"/><path d="M${cx - 17} ${cy - 14}h34v5h-34z" fill="#fff" opacity=".35"/>` +
  `<path d="M${cx} ${cy + 3}m0 0a2 2 0 1 1 2.5 -2a4.5 4.5 0 1 1 -5.5 4.5a7 7 0 1 1 8.5 -7" fill="none" stroke="#6A4418" stroke-width="1.6" stroke-linecap="round"/>`;
function boxClosed() {
  let b = `<ellipse cx="150" cy="216" rx="140" ry="12" fill="${NIGHT}" opacity=".5" filter="url(#b6)"/>`;
  let g = boxParts(100);
  // lid: top face + front band
  g += `<polygon points="34,36 266,36 286,72 14,72" fill="url(#bl)"/><polygon points="34,36 266,36 269,41 31,41" fill="#F0C884" opacity=".5"/>`;
  g += `<path d="M26 52H274" stroke="#2C1A10" stroke-width="2" opacity=".45"/>`;
  for (const [x1, x2] of [[60, 50], [240, 250]]) g += `<polygon points="${x1 - 6},36 ${x1 + 6},36 ${x2 + 7},72 ${x2 - 7},72" fill="#3A2416" opacity=".85"/>`;
  g += `<rect x="14" y="70" width="272" height="32" rx="6" fill="#7B4A25"/><rect x="14" y="70" width="272" height="6" rx="3" fill="#E7BE72" opacity=".5"/><path d="M14 100H286" stroke="#20130C" stroke-width="3" opacity=".7"/>`;
  for (const x of [50, 236]) g += `<rect x="${x - 1}" y="70" width="16" height="32" fill="#3A2416" opacity=".85"/><rect x="${x - 1}" y="70" width="4" height="32" fill="#D9A85C" opacity=".45"/>`;
  b += `<g filter="url(#gr)">${g}</g>` + latch(150, 102);
  return spriteSvg(300, 230, boxDefs(300, 230), b);
}
function boxOpen() {
  const oy = 170;
  let b = `<ellipse cx="150" cy="286" rx="140" ry="12" fill="${NIGHT}" opacity=".5" filter="url(#b6)"/>`;
  // open lid standing behind (inside face)
  let lid = `<polygon points="20,${oy - 2} 280,${oy - 2} 264,40 36,40" fill="url(#inl)"/><polygon points="36,40 264,40 262,28 38,28" fill="#8A5A30"/><polygon points="38,28 262,28 261,32 39,32" fill="#F0C884" opacity=".5"/>`;
  lid += `<path d="M30 84H270M26 128H274" stroke="#20130C" stroke-width="2" opacity=".5"/>`;
  for (const [xa, xb] of [[60, 50], [240, 250]]) lid += `<polygon points="${xa - 6},40 ${xa + 6},40 ${xb + 7},${oy} ${xb - 7},${oy}" fill="#2A1A12" opacity=".8"/>`;
  b += `<g filter="url(#gr)">${lid}</g>`;
  // interior + warm light
  b += `<rect x="24" y="${oy - 16}" width="252" height="30" rx="6" fill="#20130C"/>`;
  b += `<ellipse cx="150" cy="${oy - 30}" rx="120" ry="90" fill="url(#glow)" opacity=".8"/>`;
  // papers, journals, rolled map sticking out
  b += `<g transform="rotate(-9 110 150)"><rect x="70" y="96" width="70" height="90" rx="2" fill="${P.memoryIvory}"/><path d="M80 112h48M80 122h40M80 132h46M92 150a12 12 0 1 0 24 0a12 12 0 1 0 -24 0M98 150a6 6 0 1 0 12 0a6 6 0 1 0 -12 0" fill="none" stroke="#6B5646" stroke-width="1.4" opacity=".75"/></g>`;
  b += `<g transform="rotate(7 180 150)"><rect x="150" y="104" width="66" height="84" rx="2" fill="#F2E8D2"/><path d="M160 170l10 -16l8 8l10 -22l12 30M160 120h44M160 128h30" fill="none" stroke="#6B5646" stroke-width="1.4" opacity=".75"/></g>`;
  b += `<g transform="rotate(-24 224 150)"><rect x="214" y="84" width="18" height="100" rx="9" fill="#D9C39A"/><rect x="214" y="84" width="6" height="100" rx="3" fill="#fff" opacity=".3"/><ellipse cx="223" cy="85" rx="9" ry="4" fill="#A87C48"/></g>`;
  b += `<g transform="rotate(4 120 160)"><rect x="96" y="128" width="58" height="56" rx="3" fill="#6B2E26"/><rect x="96" y="128" width="8" height="56" fill="#3A1814"/><rect x="110" y="138" width="34" height="3" fill="${P.candleGold}" opacity=".7"/></g>`;
  b += `<ellipse cx="150" cy="${oy - 8}" rx="112" ry="26" fill="#FFE7A6" opacity=".55" filter="url(#b6)"/>`;
  b += `<g filter="url(#gr)">${boxParts(oy)}</g>`;
  b += `<rect x="22" y="${oy}" width="256" height="8" rx="4" fill="#FFE2A0" opacity=".65"/>`;
  b += `<g transform="translate(150 ${oy + 4}) scale(.8) translate(-150 ${-(oy + 2)})" opacity=".9">${latch(150, oy + 6)}</g>`;
  for (const [x, y, r0] of [[70, 70, 2.2], [120, 44, 1.6], [196, 60, 2.4], [230, 96, 1.5], [150, 84, 2], [96, 110, 1.4], [178, 30, 1.3]])
    b += `<circle cx="${x}" cy="${y}" r="${r0}" fill="#FFF3C0" opacity=".9"/>`;
  return spriteSvg(300, 300, boxDefs(300, 300), b);
}

function journalObj() {
  const defs = blur("b4", 4) + lin("lea", [[0, "#7A3B2A"], [1, "#4A2018"]], 0, 0, 1, 1) + lin("gold", [[0, "#F2D27A"], [1, "#B98A3A"]]) +
    grain("gr", "0.9", 0.45, "0.1 0.04 0.03", SBOX(170, 130), 6);
  let b = `<ellipse cx="86" cy="116" rx="78" ry="9" fill="${NIGHT}" opacity=".45" filter="url(#b4)"/>`;
  // page block
  b += `<polygon points="18,96 132,110 160,58 156,70 132,118 18,104" fill="#D8CDB6"/><path d="M20 99l112 14l26 -50M20 102l112 14" stroke="#A89A80" stroke-width="1" fill="none"/>`;
  b += `<polygon points="14,88 130,104 158,50 156,58 132,112 14,96" fill="#3A1814"/>`;
  b += `<g filter="url(#gr)"><polygon points="46,24 158,36 130,100 14,86" fill="url(#lea)"/></g>`;
  b += `<polygon points="46,24 158,36 156,40 45,28" fill="#D89A6A" opacity=".45"/><polygon points="46,24 56,25 24,88 14,86" fill="#3A1814" opacity=".6"/>`;
  b += `<polygon points="58,32 148,42 126,92 30,80" fill="none" stroke="url(#gold)" stroke-width="1.6" opacity=".8"/>`;
  // embossed spiral + small star
  b += `<g transform="translate(90 62) rotate(8) scale(1 .78)" fill="none" stroke="url(#gold)" stroke-width="2" opacity=".95">${[4, 8, 12, 16, 20, 24].map((rr) => `<circle r="${rr}"/>`).join("")}</g>`;
  // ribbon
  b += `<path d="M112 100q4 12 -2 24l8 -4l6 6q6 -14 0 -24z" fill="${P.capRed}"/>`;
  // strap
  b += `<polygon points="134,40 146,41 120,98 108,97" fill="#2E1410" opacity=".75"/><circle cx="128" cy="68" r="5" fill="url(#gold)"/>`;
  return spriteSvg(170, 130, defs, b);
}

function sketchbookObj() {
  const defs = blur("b4", 4) + lin("pg", [[0, "#F6F0E2"], [1, "#DCD2BC"]]) + lin("pgL", [[0, "#E4DAC4"], [1, "#F2EBDB"]], 0, 0, 1, 0);
  let b = `<ellipse cx="95" cy="104" rx="90" ry="10" fill="${NIGHT}" opacity=".45" filter="url(#b4)"/>`;
  b += `<polygon points="14,40 94,32 176,40 186,98 95,106 4,98" fill="#3F4F6B"/>`;
  b += `<path d="M18 38Q56 26 94 36L95 100Q54 90 8 94Z" fill="url(#pgL)"/><path d="M94 36Q134 26 172 38L182 94Q136 90 95 100Z" fill="url(#pg)"/>`;
  b += `<path d="M94 36L95 100" stroke="#9A8E78" stroke-width="2"/><path d="M8 94Q54 90 95 100Q136 90 182 94" fill="none" stroke="#B9AE96" stroke-width="3"/>`;
  // spiral binding dots
  for (let i = 0; i < 8; i++) b += `<ellipse cx="94.5" cy="${42 + i * 7.6}" rx="4" ry="1.8" fill="none" stroke="#6B6B78" stroke-width="1.4"/>`;
  // faint sketches
  b += `<g fill="none" stroke="#6B5646" stroke-width="1.2" opacity=".65" stroke-linecap="round"><path d="M28 80Q40 56 58 64T82 52"/><circle cx="46" cy="54" r="7"/><path d="M112 82l8 -26l10 18l10 -28l16 36"/><path d="M110 50h26M110 56h18"/><path d="M150 50l2.5 5l5.5 .8l-4 4l1 5.6l-5 -2.8l-5 2.8l1 -5.6l-4 -4l5.5 -.8z"/></g>`;
  // pencil
  b += `<g transform="rotate(-20 120 88)"><rect x="84" y="86" width="74" height="7" rx="2" fill="${P.candleGold}"/><rect x="84" y="86" width="74" height="2.4" fill="#fff" opacity=".35"/><polygon points="158,86 170,89.5 158,93" fill="#E8D9B8"/><polygon points="166,88.4 170,89.5 166,90.8" fill="#3A3A3A"/><rect x="78" y="86" width="8" height="7" rx="2" fill="${P.glowCoral}"/></g>`;
  return spriteSvg(190, 120, defs, b);
}

function curtainObj() {
  const defs = lin("fab", [[0, "#F4EBD6", 0.92], [0.6, "#EADFC4", 0.8], [1, "#E3D3B0", 0.55]]) + blur("b2", 2) + lin("rod", [[0, "#9A6A3A"], [1, "#5A3820"]]);
  let b = `<rect x="4" y="2" width="142" height="10" rx="5" fill="url(#rod)"/><circle cx="6" cy="7" r="6" fill="#B9823F"/><circle cx="144" cy="7" r="6" fill="#B9823F"/>`;
  b += `<path d="M12 10H138Q142 120 134 210Q140 280 130 322Q118 312 108 324Q96 310 84 326Q72 312 60 324Q48 310 36 322Q24 312 18 320Q10 250 16 180Q8 90 12 10Z" fill="url(#fab)"/>`;
  const folds = [24, 42, 60, 80, 98, 116, 130];
  folds.forEach((x, i) => {
    b += `<path d="M${x} 12Q${x + (i % 2 ? 7 : -6)} 160 ${x + (i % 2 ? -3 : 4)} 316" fill="none" stroke="#B89F72" stroke-width="${i % 2 ? 5 : 3}" opacity=".3" filter="url(#b2)"/>`;
    b += `<path d="M${x + 8} 12Q${x + (i % 2 ? 13 : 2)} 160 ${x + 7} 314" fill="none" stroke="#fff" stroke-width="3" opacity=".35" filter="url(#b2)"/>`;
  });
  for (let i = 0; i < 9; i++) b += `<path d="M${18 + i * 14} 10v10" stroke="#8A6A40" stroke-width="2" opacity=".5"/>`;
  b += `<path d="M14 300Q70 288 134 300" fill="none" stroke="#C9A15A" stroke-width="2" opacity=".45"/>`;
  return spriteSvg(150, 330, defs, b);
}

// Clock: blank dark display rect is x=27 y=30 w=96 h=44 (sprite coordinates).
export const CLOCK_DISPLAY = { x: 27, y: 30, width: 96, height: 44 };
function clockObj() {
  const d = CLOCK_DISPLAY;
  const defs = blur("b4", 4) + lin("body", [[0, "#F0E6D2"], [1, "#C9BBA0"]]) + lin("disp", [[0, "#141C30"], [1, "#24314F"]]) + lin("wood", [[0, "#9A6A3A"], [1, "#6E4424"]]);
  let b = `<ellipse cx="75" cy="102" rx="66" ry="7" fill="${NIGHT}" opacity=".45" filter="url(#b4)"/>`;
  b += `<rect x="24" y="94" width="14" height="10" rx="4" fill="#6E4424"/><rect x="112" y="94" width="14" height="10" rx="4" fill="#6E4424"/>`;
  b += `<rect x="52" y="6" width="46" height="12" rx="6" fill="${P.capRed}"/><rect x="56" y="7" width="38" height="4" rx="2" fill="#fff" opacity=".3"/>`;
  b += `<rect x="8" y="14" width="134" height="84" rx="22" fill="url(#wood)"/><rect x="14" y="18" width="122" height="76" rx="18" fill="url(#body)"/><rect x="18" y="20" width="114" height="10" rx="5" fill="#fff" opacity=".45"/>`;
  b += `<rect x="${d.x - 3}" y="${d.y - 3}" width="${d.width + 6}" height="${d.height + 6}" rx="9" fill="#8E8670"/><rect x="${d.x}" y="${d.y}" width="${d.width}" height="${d.height}" rx="6" fill="url(#disp)"/>`;
  b += `<path d="M${d.x + 6} ${d.y + 4}h${d.width - 30}" stroke="#C7D4E5" stroke-width="2" stroke-linecap="round" opacity=".18"/>`;
  for (let i = 0; i < 5; i++) b += `<rect x="${52 + i * 10}" y="82" width="6" height="6" rx="3" fill="#8E8670" opacity=".6"/>`;
  b += `<circle cx="132" cy="52" r="4" fill="${P.candleGold}"/>`;
  return spriteSvg(150, 110, defs, b);
}

const paperDefs = (w, h, seed = 8) => grain("pp", "0.85", 0.4, "0.45 0.35 0.22", SBOX(w, h), seed) + blur("b4", 4) + blur("b2", 1.2) +
  lin("pap", [[0, "#F1EADB"], [1, "#DED2B8"]], 0, 0, 1, 1) + rad("age", [[0.55, "#A87C48", 0], [1, "#A87C48", 0.35]]);
const tape = (x, y, rot) => `<rect x="${x - 22}" y="${y - 8}" width="44" height="16" fill="#E9DDB8" opacity=".8" transform="rotate(${rot} ${x} ${y})"/>`;

function drawingStaircase() {
  let b = `<rect x="10" y="12" width="214" height="284" rx="3" fill="${NIGHT}" opacity=".35" filter="url(#b4)"/>`;
  b += `<g filter="url(#pp)"><rect x="6" y="6" width="214" height="284" rx="3" fill="url(#pap)"/></g><rect x="6" y="6" width="214" height="284" rx="3" fill="url(#age)"/>`;
  b += `<path d="M6 150h214" stroke="#A89A80" stroke-width="1" opacity=".35"/>`;
  // spiral staircase: base y 272 rising, fades by y≈100
  let st = `<ellipse cx="113" cy="274" rx="70" ry="13"/><ellipse cx="113" cy="274" rx="50" ry="8" opacity=".5"/>`;
  st += spiralStairs(113, 268, 26, 58, 6.4);
  st += `<path d="M34 284q10 -6 22 0M172 284q10 -5 20 0M30 252l6 -8M190 240l6 -6" opacity=".5"/>`;
  // hatching under the base + measurement ticks
  for (let i = 0; i < 9; i++) st += `<path d="M${60 + i * 12} 282l-6 6" opacity=".45"/>`;
  st += `<path d="M196 270V180" stroke-dasharray="3 4" opacity=".5"/><path d="M192 270h8M192 180h8" opacity=".5"/>`;
  b += `<g fill="none" stroke="#54443A" stroke-width="1.5" stroke-linecap="round" filter="url(#b2)" opacity=".85">${st}</g>`;
  b += `<g fill="none" stroke="#54443A" stroke-width=".8" stroke-linecap="round" opacity=".5">${spiralStairs(114, 269, 26, 58, 6.4)}</g>`;
  b += tape(113, 8, -3);
  return spriteSvg(230, 300, paperDefs(230, 300), b);
}

function sketchNightrunner() {
  const r = rng(77);
  let b = `<rect x="14" y="16" width="536" height="376" rx="4" fill="${NIGHT}" opacity=".35" filter="url(#b4)"/>`;
  b += `<g filter="url(#pp)"><path d="M10 12L548 8L552 388L12 392Z" fill="url(#pap)"/></g><path d="M10 12L548 8L552 388L12 392Z" fill="url(#age)"/>`;
  b += `<path d="M280 10L282 390" stroke="#A89A80" stroke-width="1.2" opacity=".35"/><path d="M11 200L551 198" stroke="#A89A80" stroke-width="1" opacity=".25"/>`;
  // running horse, facing left
  const horse =
    // topline, rump, belly, chest
    `<path d="M230 178C270 168 330 166 372 180C392 188 400 208 390 228C388 240 378 248 366 246"/>` +
    `<path d="M216 242C252 260 322 260 360 246"/><path d="M200 208C195 222 202 236 216 242"/>` +
    // neck + head
    `<path d="M230 178C214 158 194 138 172 122"/><path d="M200 208C190 196 178 180 160 164"/>` +
    `<path d="M172 122C162 112 150 114 142 124L104 164C98 172 104 182 116 180L160 164"/>` +
    `<path d="M166 120l2 -18l12 14"/><path d="M110 170q6 2 10 -2"/>` +
    // mane
    `<path d="M176 124C198 112 222 120 246 106"/><path d="M186 138C210 128 232 136 258 124"/><path d="M198 154C220 146 244 152 270 142"/><path d="M212 172C232 164 252 168 276 160"/>` +
    // tail
    `<path d="M388 192C420 172 452 186 486 162"/><path d="M392 202C426 190 458 200 494 184"/><path d="M394 212C428 206 456 216 488 208"/>` +
    // front legs (reaching)
    `<path d="M218 238C198 258 168 268 140 260L126 268"/><path d="M226 244C206 266 180 276 150 270"/>` +
    `<path d="M236 250C232 282 212 302 190 318L178 324"/><path d="M248 254C246 284 226 308 202 322"/>` +
    // hind legs (pushing)
    `<path d="M368 242C394 262 420 278 450 272L462 280"/><path d="M356 250C382 272 410 288 444 284"/>` +
    `<path d="M346 254C352 284 372 302 390 322L402 328"/><path d="M334 256C338 288 358 310 378 326"/>`;
  b += `<g fill="none" stroke="#4E4038" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="2.6" opacity=".8" filter="url(#b2)">${horse}</g>` +
    `<g stroke-width="1" opacity=".55" transform="translate(1.5 -1.5)">${horse}</g>` +
    `<circle cx="146" cy="138" r="2.6" fill="#4E4038" stroke="none"/></g>`;
  // shading hatches on the torso
  let hat = "";
  for (let i = 0; i < 22; i++) hat += `<path d="M${f(232 + i * 6.4)} ${f(236 + Math.sin(i / 3) * 4)}l-9 18"/>`;
  b += `<g stroke="#4E4038" stroke-width="1" opacity=".4" stroke-linecap="round">${hat}</g>`;
  // meadow line + grass ticks + speed lines
  let g = `<path d="M40 332Q140 322 240 334T440 328T528 336"/>`;
  for (let i = 0; i < 34; i++) { const x = 46 + i * 14 + r() * 6, y = 330 + Math.sin(i / 2.4) * 4; g += `<path d="M${f(x)} ${f(y)}l${f(-2 + r() * 4)} ${f(-6 - r() * 8)}"/>`; }
  g += `<path d="M420 226h40M432 240h52M428 168h30" opacity=".5"/><path d="M60 352h90M330 356h120" opacity=".4"/>`;
  // distant hills
  g += `<path d="M40 300Q120 262 200 296M330 300Q420 256 520 298" opacity=".35"/>`;
  b += `<g fill="none" stroke="#4E4038" stroke-width="1.5" stroke-linecap="round" opacity=".7">${g}</g>`;
  // six-ring spiral in the corner
  b += `<g fill="none" stroke="#4E4038" stroke-width="1.5" opacity=".75">${rings6(470, 82, 7, 7.4)}<path d="M470 82l30 -30" stroke-dasharray="2 4"/><path d="M420 142h70M428 150h48" opacity=".6"/></g>`;
  // margin scribbles (wordless) + small arrow
  b += `<g fill="none" stroke="#4E4038" stroke-width="1.2" opacity=".5" stroke-linecap="round"><path d="M44 46h80M44 56h56M44 66h68"/><path d="M92 250q-14 -26 6 -52"/><path d="M94 194l4 6l-8 2"/></g>`;
  b += tape(280, 12, 2);
  return spriteSvg(560, 400, paperDefs(560, 400, 12), b);
}

function journalBook() {
  const W = 1100, H = 640;
  const defs = grain("pp", "0.8", 0.42, "0.45 0.36 0.24", SBOX(W, H), 14) + grain("lea", "0.5", 0.6, "0.08 0.03 0.02", SBOX(W, H), 21) + blur("b10", 10) + blur("b3", 3) +
    lin("cover", [[0, "#6E3526"], [1, "#43201A"]], 0, 0, 1, 1) + lin("pgL", [[0, "#E2D7C0"], [0.12, "#F1EADA"], [0.86, "#EFE7D5"], [1, "#CBBEA4"]], 0, 0, 1, 0) +
    lin("pgR", [[0, "#C6B99F"], [0.14, "#EFE7D5"], [0.88, "#F1EADA"], [1, "#E2D7C0"]], 0, 0, 1, 0) +
    lin("vsh", [[0, "#A87C48", 0.14], [0.2, "#A87C48", 0], [0.85, "#A87C48", 0], [1, "#A87C48", 0.18]]) + lin("gold", [[0, "#F2D27A"], [1, "#B98A3A"]]);
  let b = `<rect x="14" y="20" width="${W - 20}" height="${H - 24}" rx="26" fill="${NIGHT}" opacity=".5" filter="url(#b10)"/>`;
  b += `<g filter="url(#lea)"><rect x="4" y="4" width="${W - 8}" height="${H - 12}" rx="24" fill="url(#cover)"/></g>`;
  b += `<rect x="4" y="4" width="${W - 8}" height="10" rx="5" fill="#D89A6A" opacity=".35"/>`;
  b += `<rect x="16" y="16" width="${W - 32}" height="${H - 36}" rx="16" fill="none" stroke="url(#gold)" stroke-width="2" stroke-dasharray="2 9" opacity=".7"/>`;
  for (const [x, y, sx, sy] of [[4, 4, 1, 1], [W - 4, 4, -1, 1], [4, H - 8, 1, -1], [W - 4, H - 8, -1, -1]])
    b += `<path d="M0 26Q0 0 26 0H62Q40 14 30 30T0 62Z" transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="url(#gold)" opacity=".85"/>`;
  // page block layers
  for (let i = 3; i >= 1; i--) b += `<rect x="${34 - i * 3}" y="${28 + i * 3}" width="${W - 68 + i * 6}" height="${H - 64}" rx="8" fill="${["#D4C8AE", "#DDD2BA", "#E6DCC6"][i - 1]}"/>`;
  b += `<g filter="url(#pp)"><path d="M34 30Q290 18 548 32V604Q290 590 34 602Z" fill="url(#pgL)"/><path d="M552 32Q810 18 1066 30V602Q810 590 552 604Z" fill="url(#pgR)"/></g>`;
  b += `<path d="M34 30Q290 18 548 32V604Q290 590 34 602Z" fill="url(#vsh)"/><path d="M552 32Q810 18 1066 30V602Q810 590 552 604Z" fill="url(#vsh)"/>`;
  b += `<rect x="530" y="26" width="40" height="582" fill="#5A4632" opacity=".3" filter="url(#b10)"/><path d="M550 32V604" stroke="#7A6A54" stroke-width="2" opacity=".6"/>`;
  // ribbon bookmark + stitched edge marks
  b += `<path d="M543 22h14v${H - 14}l-7 -10l-7 10z" fill="${P.capRed}" opacity=".92"/><path d="M543 22h4v${H - 28}h-4z" fill="#fff" opacity=".18"/>`;
  for (let i = 0; i < 16; i++) b += `<path d="M543 ${60 + i * 34}h14" stroke="#B9AE96" stroke-width="2" opacity=".7"/>`;
  // faint corner ornaments on the pages
  b += `<g fill="none" stroke="#B9A47A" stroke-width="1.5" opacity=".5"><path d="M60 56q20 -6 40 0M60 56q-6 20 0 40"/><path d="M1040 56q-20 -6 -40 0M1040 56q6 20 0 40"/><path d="M60 576q20 6 40 0M60 576q-6 -20 0 -40"/><path d="M1040 576q-20 6 -40 0M1040 576q6 -20 0 -40"/></g>`;
  return spriteSvg(W, H, defs, b);
}
function journalPage() {
  const W = 520, H = 590;
  const defs = grain("pp", "0.8", 0.42, "0.45 0.36 0.24", SBOX(W, H), 17) +
    lin("pg", [[0, "#C6B99F"], [0.12, "#EFE7D5"], [0.9, "#F1EADA"], [1, "#E2D7C0"]], 0, 0, 1, 0) + lin("vsh", [[0, "#A87C48", 0.14], [0.2, "#A87C48", 0], [0.85, "#A87C48", 0], [1, "#A87C48", 0.18]]);
  let b = `<g filter="url(#pp)"><path d="M2 8Q260 -6 516 6V582Q260 570 2 584Z" fill="url(#pg)"/></g><path d="M2 8Q260 -6 516 6V582Q260 570 2 584Z" fill="url(#vsh)"/>`;
  b += `<g fill="none" stroke="#B9A47A" stroke-width="1.5" opacity=".5"><path d="M490 34q-20 -6 -40 0M490 34q6 20 0 40"/><path d="M490 556q-20 6 -40 0M490 556q6 -20 0 -40"/></g>`;
  return spriteSvg(W, H, defs, b);
}

/* ---------- write everything ---------- */
save("environments/attic/far.svg", atticFar());
save("environments/attic/back.svg", atticBack());
save("environments/attic/main.svg", atticMain());
save("environments/attic/light.svg", atticLight());
save("environments/attic/fg.svg", atticFg());
save("environments/bedroom/far.day.svg", bedroomFarDay());
save("environments/bedroom/far.night.svg", bedroomFarNight());
save("environments/bedroom/back.svg", bedroomBack());
save("environments/bedroom/main.svg", bedroomMain());
save("environments/bedroom/fg.svg", bedroomFg());
save("objects/box-closed.svg", boxClosed());
save("objects/box-open.svg", boxOpen());
save("objects/journal.svg", journalObj());
save("objects/sketchbook.svg", sketchbookObj());
save("objects/curtain.svg", curtainObj());
save("objects/clock.svg", clockObj());
save("objects/drawing-staircase.svg", drawingStaircase());
save("objects/sketch-nightrunner.svg", sketchNightrunner());
save("journal/book.svg", journalBook());
save("journal/page.svg", journalPage());
