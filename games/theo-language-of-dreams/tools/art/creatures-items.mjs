// Temporary illustrations: the black horse (three poses), journal studies,
// bird, star, counting items, pattern symbols and the gold hoofprint trace.
// Stand-ins for final artwork — see tools/art/CONTRACT.md.
import { P, spriteSvg, save, rng } from "./lib.mjs";

const f = (n) => Math.round(n * 10) / 10;
const pt = (p) => `${f(p[0])},${f(p[1])}`;

/* ------------------------------------------------------------------ horse */

const GROUND = 420;
const COAT = "#0d1324";
const COAT_FAR = "#090d19";

const POSES = {
  stand: { poll: [152, 80], head: -58, nearFore: null, earTilt: 0 },
  tap: { poll: [150, 84], head: -62, nearFore: "lift", earTilt: -6 },
  greet: { poll: [136, 150], head: -36, throat: -10, nearFore: null, earTilt: 14 },
};

const HS = 1.14;
function rot(local, deg, origin) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), x = local[0] * HS, y = local[1] * HS;
  return [origin[0] + x * c - y * s, origin[1] + x * s + y * c];
}

/** Tapered limb through joints: quads between joints plus rounded joints. */
function limb(points, widths, fill) {
  let out = "";
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1], wa = widths[i] / 2, wb = widths[i + 1] / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l;
    out += `<polygon points="${pt([a[0] + nx * wa, a[1] + ny * wa])} ${pt([b[0] + nx * wb, b[1] + ny * wb])} ${pt([b[0] - nx * wb, b[1] - ny * wb])} ${pt([a[0] - nx * wa, a[1] - ny * wa])}" fill="${fill}"/>`;
  }
  points.forEach((p, i) => {
    const bump = i === 0 || i === points.length - 1 ? 0 : 0.8;
    out += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(widths[i] / 2 + bump)}" fill="${fill}"/>`;
  });
  return out;
}

function hoof(at, deg, fill) {
  return `<g transform="translate(${pt(at)}) rotate(${deg})"><path d="M-8.5,-2 L8.5,-2 L11,15 L-14,15 Z" fill="${fill}"/></g>`;
}

/** A grounded leg: joints end at the fetlock; pastern and hoof are added. */
function groundLeg(joints, widths, hx, fill, hoofFill) {
  const top = [hx, GROUND - 15];
  return limb([...joints, top], [...widths, 14], fill) + hoof(top, 0, hoofFill);
}

function horseParts(poseName, ink = false) {
  const pose = POSES[poseName];
  const coat = ink ? "#262c44" : COAT;
  const far = ink ? "#3a4160" : COAT_FAR;
  const hoofNear = ink ? "#1c2136" : "#1b2236";
  const hoofFar = ink ? "#30364f" : "#0c111f";

  // far-side legs
  const farLegs =
    groundLeg([[242, 250], [238, 296], [237, 334], [236, 390]], [44, 27, 20, 15], 228, far, hoofFar) +
    groundLeg([[382, 236], [380, 282], [409, 332], [403, 390]], [60, 38, 21, 15], 394, far, hoofFar);

  // torso
  const torso = `<path d="M204,160 C216,148 230,145 244,147 C272,150 300,166 338,162 C372,158 402,146 424,160 C448,176 456,214 445,248 C438,270 424,283 404,277 C380,258 350,262 320,268 C290,276 255,281 228,273 C200,265 174,240 174,208 C174,186 190,170 204,160 Z" fill="${coat}"/>`;

  // neck + head
  const P0 = pose.poll, th = pose.head;
  const W = [250, 149], C = [176, 226];
  const crestEnd = rot([10, -5], th, P0);
  const T = rot([2, 38], th, P0);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
  const n1 = nrm(W, crestEnd), m1 = mid(W, crestEnd);
  const cc = [m1[0] + n1[0] * 20, m1[1] + n1[1] * 20];
  const n2 = nrm(C, T), m2 = mid(T, C);
  const tc = [m2[0] - n2[0] * (pose.throat ?? 12), m2[1] - n2[1] * (pose.throat ?? 12)];
  const neck = `<path d="M${pt(W)} Q${pt(cc)} ${pt(crestEnd)} L${pt(T)} Q${pt(tc)} ${pt(C)} L215,262 L270,215 Z" fill="${coat}"/>`;
  const head = `<g transform="translate(${pt(P0)}) rotate(${th}) scale(${HS})"><path d="M8,-9 C-20,-18 -56,-10 -90,-3 C-106,-1 -115,7 -113,18 C-111,28 -101,31 -91,28 C-74,24 -60,28 -46,40 C-28,56 0,54 10,32 C17,16 14,0 8,-9 Z" fill="${coat}"/></g>`;
  const earAt = rot([2, -7], th, P0);
  const ear = (dx, tilt, fill) => `<g transform="translate(${f(earAt[0] + dx)},${f(earAt[1])}) rotate(${tilt})"><path d="M-6,4 C-13,-10 -8,-28 1,-36 C10,-26 13,-10 8,4 Z" fill="${fill}"/></g>`;

  // near-side legs
  const hind = groundLeg([[404, 226], [396, 276], [433, 330], [425, 390]], [84, 58, 24, 16], 415, coat, hoofNear);
  let fore;
  if (pose.nearFore === "lift") {
    const fet = [207, 364], end = [213, 381];
    fore = limb([[218, 248], [200, 288], [186, 318], fet, end], [54, 32, 23, 16, 14], coat) + hoof(end, -24, hoofNear);
  } else {
    fore = groundLeg([[218, 248], [214, 296], [212, 335], [211, 390]], [54, 30, 22, 16], 203, coat, hoofNear);
  }

  // tail
  const tail = `<path d="M428,161 C468,150 506,190 500,250 C496,300 520,336 540,398 C508,388 478,352 468,300 C462,256 458,216 430,198 Z" fill="${coat}"/>`;

  // mane locks along the crest, falling on the near side
  const rnd = rng(7);
  const q = (t) => [(1 - t) ** 2 * W[0] + 2 * (1 - t) * t * cc[0] + t * t * crestEnd[0], (1 - t) ** 2 * W[1] + 2 * (1 - t) * t * cc[1] + t * t * crestEnd[1]];
  let mane = "", maneHi = "";
  const tips = 6, lower = [];
  for (let i = 0; i <= tips * 2; i++) {
    const t = 1 - (i / (tips * 2)) * 0.97;
    const a = q(t), isTip = i % 2 === 1;
    const grow = 0.55 + (1 - t) * 0.6;
    const droop = (isTip ? 54 + rnd() * 20 : 34 + rnd() * 8) * grow;
    const pnt = [a[0] + (isTip ? 2 + rnd() * 7 : -2), a[1] + droop];
    lower.push(pnt);
    if (isTip) maneHi += `<path d="M${f(a[0] + 2)},${f(a[1] + 5)} C${f(a[0] - 3)},${f(a[1] + droop * 0.5)} ${f(pnt[0] - 12)},${f(pnt[1] - 18)} ${f(pnt[0] - 2)},${f(pnt[1] - 5)}"/>`;
  }
  let md = `M${pt(q(0.03))} Q${pt(cc)} ${pt(q(1))} L${pt(lower[0])}`;
  for (let i = 1; i < lower.length - 1; i++) {
    const m = [(lower[i][0] + lower[i + 1][0]) / 2, (lower[i][1] + lower[i + 1][1]) / 2];
    md += ` Q${pt(lower[i])} ${pt(m)}`;
  }
  md += ` L${pt(lower[lower.length - 1])} Z`;
  mane = `<path d="${md}"/>`;
  const fl = rot([-4, -9], th, P0), flTip = rot([-46, 6], th, P0), flC = rot([-26, -18], th, P0), flC2 = rot([-20, 6], th, P0);
  const forelock = `<path d="M${pt(fl)} Q${pt(flC)} ${pt(flTip)} Q${pt(flC2)} ${pt(rot([6, -2], th, P0))} Z"/>`;

  return { farLegs, torso, neck, head, ear, hind, fore, tail, mane, maneHi, forelock, P0, th, far, coat,
    nose: rot([-114, 16], th, P0), eye: rot([-31, 9], th, P0), nostril: rot([-103, 13], th, P0) };
}

function horse(poseName) {
  const h = horseParts(poseName);
  const pose = POSES[poseName];
  const defs = `
<filter id="rim" x="-10%" y="-12%" width="120%" height="124%">
  <feOffset in="SourceAlpha" dx="0" dy="12" result="o2"/>
  <feComposite in="SourceAlpha" in2="o2" operator="out" result="e2"/>
  <feGaussianBlur in="e2" stdDeviation="7" result="b2"/>
  <feFlood flood-color="${P.dreamBlue}" flood-opacity=".5"/><feComposite in2="b2" operator="in"/>
  <feComposite in2="SourceAlpha" operator="in" result="soft"/>
  <feOffset in="SourceAlpha" dx="0.3" dy="4.4" result="o1"/>
  <feComposite in="SourceAlpha" in2="o1" operator="out" result="e1"/>
  <feGaussianBlur in="e1" stdDeviation="1.7" result="b1"/>
  <feFlood flood-color="${P.starSilver}" flood-opacity=".85"/><feComposite in2="b1" operator="in"/>
  <feComposite in2="SourceAlpha" operator="in" result="hard"/>
  <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="soft"/><feMergeNode in="hard"/></feMerge>
</filter>
<filter id="rimFar" x="-10%" y="-12%" width="120%" height="124%">
  <feOffset in="SourceAlpha" dx="0.4" dy="4" result="o1"/>
  <feComposite in="SourceAlpha" in2="o1" operator="out" result="e1"/>
  <feGaussianBlur in="e1" stdDeviation="2" result="b1"/>
  <feFlood flood-color="${P.dreamBlue}" flood-opacity=".5"/><feComposite in2="b1" operator="in"/>
  <feComposite in2="SourceAlpha" operator="in" result="hard"/>
  <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="hard"/></feMerge>
</filter>
<filter id="b6" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="b14" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="b30" x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation="30"/></filter>
<linearGradient id="hair" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#31446f"/><stop offset="1" stop-color="#141d36"/></linearGradient>
<radialGradient id="eye" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#5a3a20"/><stop offset=".55" stop-color="#24150c"/><stop offset="1" stop-color="#120a06"/></radialGradient>
<clipPath id="bodyClip"><path d="M204,160 C216,148 230,145 244,147 C272,150 300,166 338,162 C372,158 402,146 424,160 C448,176 456,214 445,248 C438,270 424,283 404,277 C380,258 350,262 320,268 C290,276 255,281 228,273 C200,265 174,240 174,208 C174,186 190,170 204,160 Z"/></clipPath>`;

  const eye = h.eye, nos = h.nostril;
  const body = `
<ellipse cx="300" cy="230" rx="230" ry="150" fill="${P.dreamBlue}" opacity=".16" filter="url(#b30)"/>
<ellipse cx="305" cy="${GROUND}" rx="205" ry="13" fill="${P.starSilver}" opacity=".22" filter="url(#b14)"/>
<ellipse cx="305" cy="${GROUND + 2}" rx="150" ry="7" fill="#0a1022" opacity=".55" filter="url(#b6)"/>
<g filter="url(#rimFar)">${h.farLegs}${h.ear(7, pose.earTilt + 8, h.far)}</g>
<g filter="url(#rim)">${h.tail}${h.torso}${h.neck}${h.hind}${h.fore}${h.head}${h.ear(-3, pose.earTilt - 6, h.coat)}</g>
<g clip-path="url(#bodyClip)" filter="url(#b14)" opacity=".55">
  <ellipse cx="222" cy="200" rx="26" ry="38" fill="${P.dreamBlue}" opacity=".5"/>
  <ellipse cx="400" cy="205" rx="30" ry="36" fill="${P.dreamBlue}" opacity=".5"/>
  <ellipse cx="310" cy="190" rx="60" ry="18" fill="${P.dreamBlue}" opacity=".35"/>
  <ellipse cx="310" cy="270" rx="90" ry="16" fill="#05070f" opacity=".7"/>
</g>
<g opacity=".5" stroke="${P.starSilver}" stroke-width="1.2" fill="none" stroke-linecap="round">
  <path d="M444,176 C480,184 494,226 488,268 C486,312 506,350 524,384" opacity=".55"/>
  <path d="M436,196 C462,210 472,244 470,284 C470,320 482,346 496,366" opacity=".35"/>
</g>
<g fill="url(#hair)">${h.mane}${h.forelock}</g>
<g fill="none" stroke="${P.starSilver}" stroke-width="1.5" stroke-linecap="round" opacity=".6">${h.maneHi}</g>
<g fill="none" stroke="${P.dreamBlue}" stroke-width="3" stroke-linecap="round" opacity=".3" transform="translate(5,3)">${h.maneHi}</g>
<g transform="translate(${pt(eye)})">
  <ellipse rx="8.5" ry="7" fill="${P.starSilver}" opacity=".16"/>
  <ellipse rx="5.6" ry="5.2" fill="url(#eye)"/>
  <circle cx="-1.8" cy="-1.9" r="1.7" fill="#fff" opacity=".95"/>
  <circle cx="1.8" cy="1.6" r=".8" fill="${P.libraryGold}" opacity=".7"/>
  <path d="M-7.5,-2.5 Q0,-9 7.5,-3.5" fill="none" stroke="${P.starSilver}" stroke-width="1.2" stroke-linecap="round" opacity=".55"/>
</g>
<g transform="translate(${pt(nos)}) rotate(${h.th})">
  <ellipse rx="3.6" ry="2.3" fill="#05070f"/>
  <path d="M-4,-2.4 Q0,-5 4,-2.6" fill="none" stroke="${P.starSilver}" stroke-width="1" opacity=".5" stroke-linecap="round"/>
  <path d="M-4,13 Q4,16 11,13" fill="none" stroke="#05070f" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
</g>`;
  save(`animals/horse-${poseName}.svg`, spriteSvg(560, 440, defs, body));
  return h.nose;
}

const noses = {};
for (const name of Object.keys(POSES)) noses[name] = horse(name);
console.log("horse ground line y =", GROUND, "noses:", JSON.stringify(Object.fromEntries(Object.entries(noses).map(([k, v]) => [k, v.map(Math.round)]))));

/* -------------------------------------------------------- journal studies */

function hoofPath(cx, cy, s, deg = 0) {
  return `<path transform="translate(${f(cx)},${f(cy)}) rotate(${deg}) scale(${s})" d="M-14,12 C-21,-4 -13,-19 0,-19 C13,-19 21,-4 14,12 L6.5,12 C11,0 7,-9.5 0,-9.5 C-7,-9.5 -11,0 -6.5,12 Z"/>`;
}
function starPath(cx, cy, r, seed = 1, inner = 0.45) {
  const rnd = rng(seed); let d = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = (i % 2 ? r * inner : r) * (0.93 + rnd() * 0.14);
    d += (i ? "L" : "M") + f(cx + Math.cos(a) * rr) + "," + f(cy + Math.sin(a) * rr);
  }
  return d + "Z";
}

{
  const h = horseParts("stand", true);
  const defs = `
<filter id="wash" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".7"/></filter>
<linearGradient id="ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f3653"/><stop offset="1" stop-color="#1a1f35"/></linearGradient>`;
  const body = `
<ellipse cx="190" cy="140" rx="150" ry="95" fill="${P.dreamBlue}" opacity=".3" filter="url(#wash)"/>
<ellipse cx="250" cy="110" rx="80" ry="60" fill="${P.softViolet}" opacity=".26" filter="url(#wash)"/>
<ellipse cx="120" cy="200" rx="70" ry="30" fill="${P.candleGold}" opacity=".3" filter="url(#wash)"/>
<g fill="none" stroke="${P.dustRose}" stroke-width="1.5" stroke-linecap="round" opacity=".7">
  <path d="M30,262 C110,256 230,258 352,264"/><path d="M60,270 C140,266 220,268 300,271" opacity=".6"/>
  <path d="M52,262 l-4,-12 M60,262 l2,-14 M300,264 l4,-13 M312,265 l-2,-10 M180,260 l-3,-9"/>
</g>
<g transform="translate(20,10) scale(.6)" filter="url(#soft)" opacity=".9">
  <g opacity=".75">${h.farLegs}</g>
  ${h.tail}${h.torso}${h.neck}${h.hind}${h.fore}${h.head}${h.ear(-3, -6, h.coat)}
  <g fill="#161a2e">${h.mane}${h.forelock}</g>
  <g fill="none" stroke="${P.memoryIvory}" stroke-width="1.8" stroke-linecap="round" opacity=".45">${h.maneHi}
    <path d="M244,152 C280,156 310,166 342,161 C376,156 404,152 424,168"/></g>
  <circle cx="${f(h.eye[0])}" cy="${f(h.eye[1])}" r="4" fill="${P.memoryIvory}" opacity=".8"/><circle cx="${f(h.eye[0])}" cy="${f(h.eye[1])}" r="2.4" fill="#1a1010"/>
</g>
<g fill="${P.candleGold}" stroke="${P.atticAmber}" stroke-width="1.4" stroke-linejoin="round">
  <path d="${starPath(282, 44, 11, 3)}"/><path d="${starPath(316, 70, 8, 4)}"/><path d="${starPath(254, 74, 7, 5)}"/>
</g>`;
  save("journal/illus-horse.svg", spriteSvg(380, 280, defs, body));
}

{
  const defs = `<filter id="wash" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>`;
  const ring = (rx, ry, w, o) => `<ellipse cx="190" cy="178" rx="${rx}" ry="${ry}" fill="none" stroke="${P.atticAmber}" stroke-width="${w + 1.6}" opacity="${o * 0.55}"/><ellipse cx="190" cy="178" rx="${rx}" ry="${ry}" fill="none" stroke="${P.candleGold}" stroke-width="${w}" opacity="${o}"/>`;
  const body = `
<ellipse cx="190" cy="170" rx="160" ry="70" fill="${P.candleGold}" opacity=".32" filter="url(#wash)"/>
<ellipse cx="190" cy="80" rx="110" ry="40" fill="${P.dreamBlue}" opacity=".22" filter="url(#wash)"/>
${ring(150, 54, 3, 0.55)}${ring(102, 37, 4, 0.78)}${ring(56, 20, 5, 1)}
<g fill="${P.atticAmber}">${hoofPath(190, 176, 0.8, 180)}</g>
<g fill="${P.candleGold}" stroke="${P.atticAmber}" stroke-width="1.6" stroke-linejoin="round">
  <path d="${starPath(120, 74, 15, 11)}"/><path d="${starPath(190, 52, 18, 12)}"/><path d="${starPath(260, 74, 15, 13)}"/>
</g>
<g fill="none" stroke="${P.dustRose}" stroke-width="1.4" stroke-linecap="round" opacity=".65">
  <path d="M40,244 C130,238 250,240 340,246"/><path d="M96,250 l-3,-10 M104,250 l2,-12 M280,250 l3,-11 M290,251 l-2,-9"/>
</g>`;
  save("journal/illus-three.svg", spriteSvg(380, 280, defs, body));
}

/* ------------------------------------------------------------- bird, star */

{
  const defs = `
<linearGradient id="bb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0a98c"/><stop offset="1" stop-color="${P.glowCoral}"/></linearGradient>
<linearGradient id="bw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a5806a"/><stop offset="1" stop-color="#6d5243"/></linearGradient>`;
  const body = `
<path d="M14,34 L2,44 L4,36 L1,30 Z" fill="#6d5243"/>
<path d="M12,33 C12,20 24,12 38,14 C44,8 56,8 61,17 C65,24 62,31 57,35 C54,45 42,51 30,50 C20,49 12,42 12,33 Z" fill="url(#bb)"/>
<path d="M30,50 C42,51 54,45 57,35 C50,41 38,43 26,40 C22,44 24,48 30,50 Z" fill="${P.memoryIvory}" opacity=".9"/>
<path d="M14,32 C20,22 34,22 42,29 C37,39 24,42 14,36 Z" fill="url(#bw)"/>
<path d="M18,33 C24,27 33,27 39,30" fill="none" stroke="${P.memoryIvory}" stroke-width="1.1" opacity=".55" stroke-linecap="round"/>
<path d="M62,19 L71,22 L62,26 Z" fill="${P.candleGold}" stroke="${P.atticAmber}" stroke-width=".8" stroke-linejoin="round"/>
<circle cx="54" cy="19" r="3" fill="#2a1a12"/><circle cx="55" cy="18" r="1" fill="#fff"/>
<path d="M32,50 L31,58 M40,49 L41,58 M28,58 L35,58 M38,58 L45,58" stroke="${P.atticAmber}" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
  save("objects/bird.svg", spriteSvg(72, 60, defs, body));
}

{
  const body = `
<path d="${starPath(32, 33, 26, 21, 0.47)}" fill="${P.candleGold}" opacity=".7"/>
<path d="${starPath(32, 33, 26, 21, 0.47)}" fill="none" stroke="${P.atticAmber}" stroke-width="3" stroke-linejoin="round"/>
<path d="${starPath(33, 32, 27.5, 22, 0.46)}" fill="none" stroke="#9a6526" stroke-width="1" stroke-linejoin="round" opacity=".6"/>
<path d="M24,30 L30,36 M28,26 L37,36 M34,25 L40,32" stroke="${P.libraryGold}" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>`;
  save("objects/star.svg", spriteSvg(64, 64, "", body));
}

/* ---------------------------------------------------------- counting items */

{
  let petals = "";
  for (let i = 0; i < 5; i++) petals += `<ellipse cx="36" cy="16" rx="8.5" ry="12.5" transform="rotate(${i * 72} 36 28)" fill="url(#pet)" stroke="#6a58a8" stroke-width="1"/>`;
  const defs = `<radialGradient id="pet" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="${P.softViolet}"/><stop offset="1" stop-color="#d5cbf5"/></radialGradient>`;
  const body = `
<path d="M36,36 C35,48 37,58 35,68" stroke="#5d6d55" stroke-width="3.2" fill="none" stroke-linecap="round"/>
<path d="M36,54 C46,46 56,48 58,50 C54,58 44,60 36,56 Z" fill="${P.mossedEarth}" stroke="#55634d" stroke-width="1"/>
<path d="M35,60 C26,54 18,56 16,58 C20,65 29,66 35,63 Z" fill="#86957d" stroke="#55634d" stroke-width="1"/>
${petals}
<circle cx="36" cy="28" r="6.5" fill="${P.candleGold}" stroke="${P.atticAmber}" stroke-width="1.4"/><circle cx="34.5" cy="26.5" r="2" fill="${P.libraryGold}"/>`;
  save("objects/item-flower.svg", spriteSvg(72, 72, defs, body));
}
{
  const defs = `<radialGradient id="st" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#d9b08c"/><stop offset=".6" stop-color="${P.dustRose}"/><stop offset="1" stop-color="#5e4638"/></radialGradient>
<filter id="b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>`;
  const body = `
<ellipse cx="37" cy="58" rx="24" ry="5" fill="#1a2238" opacity=".35" filter="url(#b)"/>
<path d="M10,42 C8,28 20,16 37,16 C54,16 65,27 63,42 C61,54 50,60 36,60 C22,60 12,54 10,42 Z" fill="url(#st)" stroke="#4e3a2f" stroke-width="1.2"/>
<path d="M36,40 c0,-4 6,-4 6,1 c0,6 -10,7 -11,-1 c-1,-10 14,-12 17,-1 c2,11 -10,16 -19,11" fill="none" stroke="${P.libraryGold}" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
<ellipse cx="27" cy="26" rx="9" ry="4.5" fill="#fff" opacity=".35" transform="rotate(-22 27 26)"/>`;
  save("objects/item-stone.svg", spriteSvg(72, 72, defs, body));
}
{
  const defs = `<linearGradient id="cv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5f85bd"/><stop offset="1" stop-color="#34507e"/></linearGradient>`;
  const body = `
<path d="M12,22 L44,12 L62,18 L62,52 L30,62 L12,56 Z" fill="#2a3f66" stroke="#1d2b48" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M30,28 L62,18 L62,52 L30,62 Z" fill="${P.memoryIvory}" stroke="#b9ae98" stroke-width="1"/>
<path d="M33,33 L60,24.5 M33,39 L60,30.5 M33,45 L60,36.5 M33,51 L60,42.5 M33,57 L60,48.5" stroke="#b9ae98" stroke-width=".9"/>
<path d="M12,22 L44,12 L62,18 L30,28 Z" fill="url(#cv)" stroke="${P.candleGold}" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M12,22 L30,28 L30,62 L12,56 Z" fill="#3d5c90" stroke="${P.candleGold}" stroke-width="1.6" stroke-linejoin="round"/>
<path d="${starPath(37, 20, 5, 31)}" fill="${P.libraryGold}" transform="skewX(-20) translate(7,0)"/>
<path d="M17,30 L26,33 M17,50 L26,53" stroke="${P.candleGold}" stroke-width="1.6" stroke-linecap="round"/>`;
  save("objects/item-book.svg", spriteSvg(72, 72, defs, body));
}
{
  const defs = `<filter id="g" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>
<linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.libraryGold}"/><stop offset="1" stop-color="${P.candleGold}"/></linearGradient>`;
  const body = `
<g fill="${P.candleGold}" opacity=".55" filter="url(#g)">${hoofPath(36, 38, 1.5)}</g>
<g fill="url(#hg)" stroke="${P.atticAmber}" stroke-width="1.5" stroke-linejoin="round">${hoofPath(36, 38, 1.45)}</g>
<path d="M36,36 L31,50 L41,50 Z" fill="${P.atticAmber}" opacity=".75"/>`;
  save("objects/item-hoofprint.svg", spriteSvg(72, 72, defs, body));
}

/* ---------------------------------------------------------------- symbols */

function tile(name, glow, inner) {
  const defs = `
<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#31446f"/><stop offset="1" stop-color="${P.midnight}"/></linearGradient>
<linearGradient id="rimg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P.libraryGold}"/><stop offset="1" stop-color="${P.atticAmber}"/></linearGradient>
<filter id="g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter>`;
  const body = `
<rect x="5" y="5" width="100" height="100" rx="24" fill="url(#t)" stroke="url(#rimg)" stroke-width="3.5"/>
<rect x="11" y="11" width="88" height="88" rx="19" fill="none" stroke="${P.starSilver}" stroke-width="1" opacity=".22"/>
<circle cx="55" cy="55" r="27" fill="${glow}" opacity=".45" filter="url(#g)"/>
${inner}`;
  save(`symbols/sym-${name}.svg`, spriteSvg(110, 110, defs, body));
}
tile("star", P.libraryGold, `<path d="${starPath(55, 57, 30, 41, 0.45)}" fill="${P.libraryGold}" stroke="#fff4cf" stroke-width="1.5" stroke-linejoin="round"/>`);
tile("moon", P.starSilver, `<path d="M66,27 A30,30 0 1 0 84,68 A24,24 0 1 1 66,27 Z" fill="${P.moonWhite}" stroke="${P.starSilver}" stroke-width="1.5" stroke-linejoin="round"/>`);
{
  let d = "";
  for (let i = 0; i <= 150; i++) {
    const t = i / 150, a = t * Math.PI * 2 * 2.75 - Math.PI / 2, r = 3 + t * 27;
    d += (i ? "L" : "M") + f(55 + Math.cos(a) * r) + "," + f(55 + Math.sin(a) * r);
  }
  tile("spiral", P.softViolet, `<path d="${d}" fill="none" stroke="#d9cffa" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`);
}

/* ------------------------------------------------------------------ trace */

{
  const defs = `<filter id="g" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".6"/></filter>`;
  const prints = [[38, 56, 1.0, -78, 0.95], [102, 40, 0.85, -84, 0.8], [160, 50, 0.7, -74, 0.62]];
  const body = prints.map(([x, y, s, r, o]) => `
<g transform="translate(${x},${y}) scale(1,.62)" opacity="${o}">
  <g fill="${P.candleGold}" opacity=".7" filter="url(#g)">${hoofPath(0, 0, s * 1.25, r)}</g>
  <g fill="${P.libraryGold}" filter="url(#s)">${hoofPath(0, 0, s, r)}</g>
</g>`).join("");
  save("objects/trace-nightrunner.svg", spriteSvg(200, 90, defs, body));
}
