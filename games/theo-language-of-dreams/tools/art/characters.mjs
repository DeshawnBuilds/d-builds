// Temporary character illustrations: Theo (5 poses), Amaru (3), Amaru's
// feather and the six feeling medallions. Run: node tools/art/characters.mjs
import { P, spriteSvg, save, rng } from "./lib.mjs";

const f = (n) => Math.round(n * 10) / 10;

/* ------------------------------------------------------------------ */
/* Shared defs                                                         */
/* ------------------------------------------------------------------ */

// Star-silver rim light on the upper-right edge, midnight shade lower-left.
const RIM = `
<filter id="rim" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
  <feOffset in="SourceAlpha" dx="-3" dy="2.5" result="o1"/>
  <feComposite in="SourceAlpha" in2="o1" operator="out" result="e1"/>
  <feGaussianBlur in="e1" stdDeviation="1.3" result="b1"/>
  <feFlood flood-color="${P.starSilver}" flood-opacity=".6"/>
  <feComposite in2="b1" operator="in" result="c1"/>
  <feComposite in="c1" in2="SourceAlpha" operator="in" result="rimL"/>
  <feOffset in="SourceAlpha" dx="4" dy="-3" result="o2"/>
  <feComposite in="SourceAlpha" in2="o2" operator="out" result="e2"/>
  <feGaussianBlur in="e2" stdDeviation="2.4" result="b2"/>
  <feFlood flood-color="${P.midnight}" flood-opacity=".34"/>
  <feComposite in2="b2" operator="in" result="c2"/>
  <feComposite in="c2" in2="SourceAlpha" operator="in" result="rimD"/>
  <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="rimD"/><feMergeNode in="rimL"/></feMerge>
</filter>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="soft6" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>`;

const THEO_DEFS = `${RIM}
<radialGradient id="skin" cx=".62" cy=".38" r=".75"><stop offset="0" stop-color="#A9744F"/><stop offset=".6" stop-color="${P.skin}"/><stop offset="1" stop-color="#73492F"/></radialGradient>
<linearGradient id="cap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8E1A1C"/><stop offset=".55" stop-color="#B32425"/><stop offset="1" stop-color="#C8332F"/></linearGradient>
<linearGradient id="brim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B42626"/><stop offset="1" stop-color="#7C1518"/></linearGradient>
<linearGradient id="tee" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#CFC7B6"/><stop offset=".4" stop-color="#F1ECDF"/><stop offset="1" stop-color="#FAF7EE"/></linearGradient>
<radialGradient id="iris" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#6B4124"/><stop offset="1" stop-color="#2E1A0E"/></radialGradient>
<linearGradient id="blanket" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6F8FC0"/><stop offset="1" stop-color="#3D5C90"/></linearGradient>`;

const SKIN = P.skin, SKIN_L = "#A9744F", SKIN_D = "#6E452D";
const CURL = "#1C1613", CURL_L = "#3A2D27";
const TEE = "#F1ECDF", JEANS = "#585C66", JEANS_D = "#464A54", JEANS_L = "#6E727D";
const SHOE = "#8D9097", SHOE_D = "#6F7279", WHITE = "#F3F1EA";

/* ------------------------------------------------------------------ */
/* Theo                                                                */
/* ------------------------------------------------------------------ */

/** Theo's head, drawn around (0,0); about 84 wide and 100 tall at k=1. */
function theoHead({ x, y, k = 1, rot = 0, closed = false, smile = 1, seed = 7 }) {
  const r = rng(seed);
  const curl = (cx, cy, rad, c = CURL) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rad)}" fill="${c}"/>`;
  let back = "";
  // big soft cloud of coils behind the head and puffing out under the cap
  const ring = [
    [-40, -16, 13], [-46, -2, 14], [-47, 13, 14], [-43, 27, 13], [-34, 38, 12], [-22, 44, 10],
    [-36, 2, 15], [-30, 24, 14], [41, -8, 10], [44, 4, 10], [42, 16, 9], [36, 27, 8],
  ];
  for (const [cx, cy, rad] of ring) back += curl(cx, cy, rad);
  let lights = "";
  for (const [cx, cy, rad] of ring) {
    for (let i = 0; i < 3; i++) {
      const a = r() * 6.28, d = r() * rad * 0.6;
      lights += `<circle cx="${f(cx + Math.cos(a) * d)}" cy="${f(cy + Math.sin(a) * d)}" r="${f(2 + r() * 2.2)}" fill="none" stroke="${CURL_L}" stroke-width="1.3" opacity=".8"/>`;
    }
  }
  const eye = (ex, ey, rx, ry) =>
    closed
      ? `<path d="M${ex - rx},${ey + 1} Q${ex},${ey + 7} ${ex + rx},${ey + 1}" fill="none" stroke="#2A1A12" stroke-width="2.4" stroke-linecap="round"/>
         <path d="M${ex - rx + 1},${ey + 3.4} l-2.4,2.4 M${ex},${ey + 5} l0,3 M${ex + rx - 1},${ey + 3.4} l2.4,2.4" stroke="#2A1A12" stroke-width="1.3" stroke-linecap="round"/>`
      : `<ellipse cx="${ex}" cy="${ey}" rx="${rx}" ry="${ry}" fill="#FBF8F2"/>
         <ellipse cx="${ex + 1.2}" cy="${ey + 0.8}" rx="${f(rx * 0.8)}" ry="${f(ry * 0.8)}" fill="url(#iris)"/>
         <circle cx="${ex + 1.2}" cy="${ey + 0.8}" r="${f(rx * 0.4)}" fill="#120A06"/>
         <circle cx="${f(ex - rx * 0.12)}" cy="${f(ey - ry * 0.34)}" r="${f(rx * 0.3)}" fill="#fff"/>
         <circle cx="${f(ex + rx * 0.45)}" cy="${f(ey + ry * 0.4)}" r="${f(rx * 0.13)}" fill="#fff" opacity=".8"/>
         <path d="M${ex - rx - 0.6},${ey - 1.5} Q${ex},${f(ey - ry - 3.4)} ${ex + rx + 0.6},${ey - 1.5}" fill="none" stroke="#2A1A12" stroke-width="2.3" stroke-linecap="round"/>`;
  const mouth = closed
    ? `<path d="M5,29 Q12,32.5 19,29" fill="none" stroke="#5A2F22" stroke-width="2" stroke-linecap="round"/>`
    : `<path d="M2,${f(27.5 - smile)} Q12,${f(31 + smile * 4)} 22,${f(26.8 - smile)}" fill="none" stroke="#552A1E" stroke-width="2.3" stroke-linecap="round"/>
       <path d="M8,${f(34.5 + smile * 2)} Q12,${f(36 + smile * 2)} 16,${f(34.3 + smile * 2)}" fill="none" stroke="${SKIN_L}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`;
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${rot}) scale(${k})">
    ${back}${lights}
    <ellipse cx="-35" cy="11" rx="7.5" ry="10.5" fill="${SKIN_D}"/><ellipse cx="-34" cy="11.5" rx="4" ry="6.5" fill="#5C3824"/>
    <path d="M-34,6 C-36,-22 -16,-30 4,-30 C24,-30 40,-20 38,6 C37,26 26,44 4,45 C-18,45 -33,28 -34,6Z" fill="url(#skin)"/>
    <ellipse cx="4" cy="-9" rx="36" ry="9" fill="#4A2A1A" opacity=".32" filter="url(#soft)"/>
    <ellipse cx="-14" cy="23" rx="8" ry="5" fill="${P.glowCoral}" opacity=".26"/><ellipse cx="28" cy="22" rx="6" ry="4.6" fill="${P.glowCoral}" opacity=".26"/>
    ${closed ? "" : `<path d="M-13,-4.5 Q-5,-9 4,-5.4" fill="none" stroke="${CURL}" stroke-width="2.7" stroke-linecap="round"/><path d="M16,-5.6 Q23,-8.6 30,-4.6" fill="none" stroke="${CURL}" stroke-width="2.6" stroke-linecap="round"/>`}
    ${closed ? `<path d="M-13,-1 Q-5,-4 4,-1.6" fill="none" stroke="${CURL}" stroke-width="2.5" stroke-linecap="round"/><path d="M16,-1.8 Q23,-4 30,-1" fill="none" stroke="${CURL}" stroke-width="2.4" stroke-linecap="round"/>` : ""}
    ${eye(-5, 9, 8.6, 9.8)}${eye(23, 9, 7.2, 9.4)}
    <path d="M10,18 Q15,24 19,19" fill="none" stroke="#5F3A25" stroke-width="2" stroke-linecap="round" opacity=".75"/>
    <ellipse cx="14.5" cy="17" rx="2.6" ry="1.8" fill="#C08B63" opacity=".55"/>
    ${mouth}
    <!-- cap -->
    <path d="M-41,-7 C-45,-46 -14,-59 6,-58 C30,-57 44,-38 41,-12 C22,-19 -14,-17 -41,-7Z" fill="url(#cap)"/>
    <path d="M6,-58 C2,-44 2,-28 4,-16" fill="none" stroke="#7E1619" stroke-width="1.2" opacity=".6"/>
    <path d="M-20,-52 C-26,-40 -28,-24 -27,-11" fill="none" stroke="#7E1619" stroke-width="1.1" opacity=".5"/>
    <path d="M28,-50 C33,-40 35,-26 34,-14" fill="none" stroke="#7E1619" stroke-width="1.1" opacity=".5"/>
    <ellipse cx="6" cy="-57.5" rx="4.4" ry="2.4" fill="#C93A34"/>
    <path d="M-30,-38 C-20,-52 -2,-55 10,-53" fill="none" stroke="#E8685C" stroke-width="3" stroke-linecap="round" opacity=".35"/>
    <path d="M-2,-14.5 C20,-24 56,-22 72,-9 C60,-1 30,-6 2,-7.5Z" fill="url(#brim)"/>
    <path d="M0,-14.6 C22,-23.6 54,-21.5 70,-9.6" fill="none" stroke="#D9483F" stroke-width="1.6" opacity=".7" stroke-linecap="round"/>
    <g transform="translate(15,-27) rotate(3) skewX(-4)">
      <text x="0" y="0" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="17" fill="#8A5A1E" stroke="#8A5A1E" stroke-width="1.6">RYF</text>
      <text x="0" y="-0.8" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="17" fill="#EBC062">RYF</text>
    </g>
  </g>`;
}

const line = (pts, w, c, extra = "", cap = "round") =>
  `<path d="M${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(" L")}" fill="none" stroke="${c}" stroke-width="${f(w)}" stroke-linecap="${cap}" stroke-linejoin="round" ${extra}/>`;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Gray canvas low-top; origin is under the ankle, toe points +x. */
function sneaker([x, y], rot = 0, flip = 1, k = 1) {
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${rot}) scale(${flip * k},${k})">
    <path d="M-14,-7 L-14,-24 Q-3,-29 7,-24 L19,-15 Q31,-13 32,-6 Z" fill="${SHOE}"/>
    <path d="M-14,-24 Q-3,-29 7,-24 L9,-22 Q-3,-25 -14,-20Z" fill="${SHOE_D}"/>
    <path d="M-14,-12 L-5,-12 L-5,-7 L-14,-7Z" fill="${SHOE_D}" opacity=".6"/>
    <path d="M18.5,-15.4 Q31.5,-13.4 32,-6 L15,-6 Q14,-11.6 18.5,-15.4Z" fill="${WHITE}"/>
    <path d="M-15,-7 L32.4,-7 Q34,-3 31,0 L-13,0 Q-16.4,-2 -15,-7Z" fill="${WHITE}"/>
    <path d="M-14,-3 L32,-3" stroke="#C9C5BA" stroke-width="1"/>
    <path d="M3,-22.4 L10,-17.4 M6.4,-24.4 L13.6,-18.4 M0.6,-19.6 L7,-15" stroke="${WHITE}" stroke-width="2" stroke-linecap="round"/>
  </g>`;
}

function hand([x, y], k, open = 0, ang = 0) {
  if (open) {
    return `<g transform="translate(${f(x)},${f(y)}) rotate(${ang}) scale(${k})">
      <path d="M-8,-6 Q2,-10 12,-7 L26,-5 Q29,-3 26,-1 L14,0 L25,3 Q27,6 23,6.5 L11,5.5 Q3,9 -7,6 Z" fill="${SKIN}"/>
      <path d="M-2,-8 Q4,-17 10,-15 Q12,-12 7,-8Z" fill="${SKIN}"/>
      <path d="M-5,2 Q6,5 14,1.6" fill="none" stroke="${SKIN_L}" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
    </g>`;
  }
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${ang}) scale(${k})">
    <ellipse cx="0" cy="2" rx="9" ry="10.5" fill="${SKIN}"/>
    <ellipse cx="6.4" cy="-1" rx="3.6" ry="5.6" fill="${SKIN}" transform="rotate(-20 6.4 -1)"/>
    <path d="M-4,4 q4,5 8,1" fill="none" stroke="${SKIN_D}" stroke-width="1.3" opacity=".55" stroke-linecap="round"/>
    <ellipse cx="-2" cy="-2" rx="3.6" ry="4.6" fill="${SKIN_L}" opacity=".5"/>
  </g>`;
}

/**
 * Draws Theo from a pose of joints. Arm/leg index 0 is the far (drawn first)
 * side, 1 the near side.
 */
function theo(p) {
  const k = p.k ?? 1;
  const aw = 18 * k, lw = 32 * k;
  const arm = (i) => {
    const [s, e, h] = p.arms[i];
    const sl = lerp(s, e, 0.5);
    return `${line([s, e, h], aw, SKIN)}${line([lerp(s, e, 0.1), e, lerp(e, h, 0.8)], aw * 0.36, SKIN_L, 'opacity=".45"')}
      ${line([s, sl], aw + 7 * k, TEE)}${line([lerp(s, sl, 0.86), sl], aw + 7 * k, "#D8D0BF", 'opacity=".55"', "butt")}
      ${hand(h, k, p.open?.[i] ?? 0, p.handAng?.[i] ?? 0)}`;
  };
  const leg = (i) => {
    const [h, kn, a] = p.legs[i];
    const ft = p.feet[i];
    const shade = i === 0 ? JEANS_D : JEANS;
    return `${sneaker(ft.at, ft.rot ?? 0, ft.flip ?? 1, k * 1.22)}
      ${line([h, kn, a], lw, shade)}
      ${line([lerp(h, kn, 0.15), kn, lerp(kn, a, 0.9)], lw * 0.3, JEANS_L, `opacity=".5" transform="translate(${f(3 * k)},0)"`)}
      ${line([lerp(kn, a, 0.93), a], lw + 2 * k, JEANS_D, 'opacity=".7"', "butt")}`;
  };
  const [sA, sB] = p.shoulders, [hA, hB] = p.hips;
  const torso = `<path d="M${f(sA[0])},${f(sA[1])} L${f(sB[0])},${f(sB[1])} L${f(hB[0])},${f(hB[1])} L${f(hA[0])},${f(hA[1])}Z" fill="url(#tee)" stroke="url(#tee)" stroke-width="${f(17 * k)}" stroke-linejoin="round"/>`;
  const fold = `<path d="M${f(lerp(sA, hA, 0.55)[0] + 4)},${f(lerp(sA, hA, 0.55)[1])} Q${f(lerp(sA, hB, 0.7)[0])},${f(lerp(sA, hB, 0.7)[1])} ${f(lerp(sB, hB, 0.92)[0] - 3)},${f(lerp(sB, hB, 0.92)[1])}" fill="none" stroke="#CFC7B5" stroke-width="${f(2.2 * k)}" stroke-linecap="round" opacity=".7"/>`;
  const neckTop = p.neck;
  const sm = lerp(sA, sB, 0.5);
  const neck = `${line([sm, neckTop], 18 * k, SKIN_D)}
    <g transform="rotate(${p.collarRot ?? 0} ${f(sm[0])} ${f(sm[1])})">
      <ellipse cx="${f(sm[0])}" cy="${f(sm[1] - 7 * k)}" rx="${f(12 * k)}" ry="${f(7 * k)}" fill="${SKIN_D}"/>
      <path d="M${f(sm[0] - 14 * k)},${f(sm[1] - 9 * k)} Q${f(sm[0])},${f(sm[1] + 7 * k)} ${f(sm[0] + 14 * k)},${f(sm[1] - 9 * k)}" fill="none" stroke="#D2CAB8" stroke-width="${f(3.2 * k)}" stroke-linecap="round"/>
    </g>`;
  const pelvis = line([hA, hB], lw, JEANS);
  const order = p.order ?? ["arm0", "leg0", "leg1", "pelvis", "torso", "neck", "arm1", "head"];
  const parts = {
    arm0: arm(0), arm1: arm(1), leg0: leg(0), leg1: leg(1), pelvis, torso: torso + fold, neck,
    head: theoHead({ ...p.head, k: (p.head.k ?? 1.05) * k }),
    extra: p.extra ?? "",
  };
  return `<g filter="url(#rim)">${order.map((o) => parts[o]).join("\n")}</g>`;
}

function theoStand() {
  const pose = {
    head: { x: 98, y: 70, rot: 2, smile: 1 },
    neck: [97, 112], shoulders: [[71, 140], [123, 140]], hips: [[78, 224], [116, 224]],
    arms: [[[60, 144], [52, 188], [57, 228]], [[134, 144], [142, 188], [138, 229]]],
    legs: [[[80, 236], [78, 300], [77, 360]], [[116, 236], [118, 300], [120, 360]]],
    feet: [{ at: [74, 395], rot: 0 }, { at: [118, 395], rot: 0 }],
    order: ["leg0", "leg1", "pelvis", "arm0", "torso", "neck", "arm1", "head"],
  };
  save("characters/theo-stand.svg", spriteSvg(200, 400, THEO_DEFS, theo(pose)));
}

function theoReach() {
  const pose = {
    head: { x: 100, y: 70, rot: -4, smile: 1.3 },
    neck: [98, 112], shoulders: [[71, 140], [123, 140]], hips: [[78, 224], [116, 224]],
    arms: [[[60, 144], [51, 188], [55, 228]], [[134, 144], [178, 162], [216, 152]]],
    open: [0, 1], handAng: [0, -8],
    legs: [[[80, 236], [76, 300], [72, 360]], [[116, 236], [121, 300], [126, 360]]],
    feet: [{ at: [69, 395], rot: 0 }, { at: [124, 395], rot: 0 }],
    order: ["leg0", "leg1", "pelvis", "arm0", "torso", "neck", "arm1", "head"],
  };
  save("characters/theo-reach.svg", spriteSvg(260, 400, THEO_DEFS, theo(pose)));
}

function theoSit() {
  const pose = {
    head: { x: 122, y: 70, rot: 1, smile: 0.9 },
    neck: [121, 112], shoulders: [[95, 138], [147, 138]], hips: [[100, 210], [142, 210]],
    arms: [[[84, 142], [64, 184], [58, 224]], [[158, 142], [178, 184], [186, 224]]],
    legs: [[[102, 224], [44, 240], [142, 256]], [[140, 224], [198, 240], [100, 258]]],
    feet: [{ at: [156, 277], rot: -6, flip: 1 }, { at: [84, 278], rot: 6, flip: -1 }],
    order: ["leg0", "leg1", "pelvis", "torso", "neck", "arm0", "arm1", "head"],
  };
  save("characters/theo-sit.svg", spriteSvg(240, 280, THEO_DEFS, theo(pose)));
}

function theoFloat() {
  const pose = {
    k: 0.9,
    head: { x: 262, y: 104, rot: -10, smile: 1.6 },
    neck: [244, 130], shoulders: [[218, 112], [240, 152]], hips: [[140, 166], [154, 196]],
    arms: [[[214, 106], [190, 72], [160, 48]], [[246, 158], [288, 182], [326, 174]]],
    open: [0, 1], handAng: [-40, -6],
    legs: [[[132, 170], [88, 164], [50, 184]], [[148, 200], [102, 214], [66, 242]]],
    feet: [{ at: [26, 196], rot: 63 }, { at: [44, 259], rot: 52 }],
    collarRot: 62,
    order: ["arm0", "leg0", "leg1", "pelvis", "torso", "neck", "arm1", "head"],
  };
  save("characters/theo-float.svg", spriteSvg(360, 300, THEO_DEFS, theo(pose)));
}

function theoSleep() {
  const body = `
  <g filter="url(#rim)">
    <!-- shoulder and sleeve peeking above the blanket -->
    <path d="M150,100 Q176,72 204,86 L214,124 L150,130Z" fill="url(#tee)"/>
    <!-- blanket mound, tucked up to the shoulder -->
    <path d="M6,168 C2,122 40,94 96,98 C130,86 166,94 188,106 C206,116 232,140 246,168Z" fill="url(#blanket)"/>
    <path d="M150,106 C170,102 192,108 206,122 C192,116 170,114 152,118Z" fill="#9DB6DC" opacity=".8"/>
    <path d="M30,152 C50,122 90,114 130,124 M70,162 C96,142 130,140 170,148" fill="none" stroke="#31507F" stroke-width="3" stroke-linecap="round" opacity=".45"/>
    <path d="M40,120 C70,102 110,102 140,108" fill="none" stroke="#A9C0E2" stroke-width="3" stroke-linecap="round" opacity=".45"/>
    ${hand([196, 136], 0.95, 0, 70)}
    ${theoHead({ x: 222, y: 84, k: 0.98, rot: 26, closed: true })}
  </g>`;
  save("characters/theo-sleep.svg", spriteSvg(300, 170, THEO_DEFS, body));
}

/* ------------------------------------------------------------------ */
/* Amaru                                                               */
/* ------------------------------------------------------------------ */

const AM = { deep: "#1B2B50", blue: "#2F4F86", sky: "#3F68A6", light: "#5C84BE", gray: "#AEB9CC", cream: "#F1E6CC", creamD: "#D6C39C" };

const AMARU_DEFS = `${RIM}
<linearGradient id="abody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${AM.sky}"/><stop offset=".55" stop-color="${AM.blue}"/><stop offset="1" stop-color="${AM.deep}"/></linearGradient>
<linearGradient id="awing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${AM.blue}"/><stop offset="1" stop-color="#14203D"/></linearGradient>
<radialGradient id="adisk" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#FBF3DF"/><stop offset=".7" stop-color="${AM.cream}"/><stop offset="1" stop-color="${AM.creamD}"/></radialGradient>
<radialGradient id="aeye" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#FBD873"/><stop offset=".6" stop-color="#E7A93F"/><stop offset="1" stop-color="#B9772A"/></radialGradient>
<linearGradient id="achest" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9DFC8"/><stop offset=".5" stop-color="${AM.gray}"/><stop offset="1" stop-color="#6F86AE"/></linearGradient>
<radialGradient id="aglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${P.libraryGold}" stop-opacity=".5"/><stop offset="1" stop-color="${P.libraryGold}" stop-opacity="0"/></radialGradient>`;

function flecks(r, n, x0, y0, w, h, inside = () => true) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * w, y = y0 + r() * h;
    if (!inside(x, y)) continue;
    const gold = r() > 0.55;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.7 + r() * 1.3)}" fill="${gold ? P.libraryGold : P.moonWhite}" opacity="${f(0.45 + r() * 0.5)}"/>`;
  }
  return s;
}

/** Amaru's head around (0,0); about 150 wide at k=1. look: -1..1 shifts the face. */
function amaruHead({ x, y, k = 1, look = 0.15, rot = 0, seed = 3 }) {
  const r = rng(seed);
  const sx = look * 12;
  const eye = (ex, rx) => `
    <circle cx="${f(ex)}" cy="2" r="${f(rx + 3)}" fill="#3A2A1A" opacity=".55"/>
    <circle cx="${f(ex)}" cy="2" r="${rx}" fill="url(#aeye)"/>
    <circle cx="${f(ex + look * 3)}" cy="3" r="${f(rx * 0.5)}" fill="#161012"/>
    <circle cx="${f(ex - rx * 0.3 + look * 2)}" cy="${f(-rx * 0.34)}" r="${f(rx * 0.28)}" fill="#fff"/>
    <circle cx="${f(ex + rx * 0.36)}" cy="${f(rx * 0.5)}" r="${f(rx * 0.1)}" fill="#fff" opacity=".7"/>
    <path d="M${f(ex - rx - 2)},-7 Q${f(ex)},${f(-rx - 13)} ${f(ex + rx + 2)},-7 Q${f(ex)},${f(-rx * 0.82)} ${f(ex - rx - 2)},-7Z" fill="#D9C8A2"/>
    <path d="M${f(ex - rx - 2)},-7 Q${f(ex)},${f(-rx * 0.82)} ${f(ex + rx + 2)},-7" fill="none" stroke="#6B5840" stroke-width="1.5" stroke-linecap="round" opacity=".6"/>`;
  let ruff = "";
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const rx = 64 + Math.abs(Math.cos(a)) * 6, ry = 50;
    ruff += `<ellipse cx="${f(sx + Math.cos(a) * rx)}" cy="${f(4 + Math.sin(a) * ry)}" rx="7" ry="4" fill="${i % 2 ? AM.sky : AM.light}" opacity=".7" transform="rotate(${f((a * 180) / Math.PI)} ${f(sx + Math.cos(a) * rx)} ${f(4 + Math.sin(a) * ry)})"/>`;
  }
  return `<g transform="translate(${f(x)},${f(y)}) rotate(${rot}) scale(${k})">
    <!-- soft ear tufts -->
    <path d="M-62,-26 C-78,-54 -70,-74 -56,-82 C-52,-62 -40,-50 -26,-46Z" fill="${AM.blue}"/>
    <path d="M62,-26 C78,-54 70,-74 56,-82 C52,-62 40,-50 26,-46Z" fill="${AM.blue}"/>
    <path d="M-60,-40 C-66,-56 -62,-68 -57,-74" fill="none" stroke="${AM.light}" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <path d="M60,-40 C66,-56 62,-68 57,-74" fill="none" stroke="${AM.light}" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="0" cy="0" rx="76" ry="64" fill="url(#abody)"/>
    ${flecks(r, 34, -70, -60, 140, 50, (px, py) => (px * px) / (72 * 72) + (py * py) / (60 * 60) < 0.9)}
    ${ruff}
    <!-- heart-shaped cream facial disk -->
    <path d="M${f(sx)},-26 C${f(sx + 18)},-50 ${f(sx + 66)},-44 ${f(sx + 66)},0 C${f(sx + 66)},34 ${f(sx + 26)},50 ${f(sx)},52 C${f(sx - 26)},50 ${f(sx - 66)},34 ${f(sx - 66)},0 C${f(sx - 66)},-44 ${f(sx - 18)},-50 ${f(sx)},-26Z" fill="url(#adisk)"/>
    <path d="M${f(sx)},-24 C${f(sx - 4)},-6 ${f(sx - 4)},8 ${f(sx)},18" fill="none" stroke="${AM.creamD}" stroke-width="2" opacity=".7"/>
    <ellipse cx="${f(sx - 31)}" cy="4" rx="27" ry="26" fill="#E3D3AE" opacity=".55"/><ellipse cx="${f(sx + 31)}" cy="4" rx="27" ry="26" fill="#E3D3AE" opacity=".55"/>
    ${eye(sx - 31, 18)}${eye(sx + 31, 18)}
    <path d="M${f(sx - 6)},18 Q${f(sx)},12 ${f(sx + 6)},18 Q${f(sx + 4)},32 ${f(sx)},36 Q${f(sx - 4)},32 ${f(sx - 6)},18Z" fill="#D79A3C"/>
    <path d="M${f(sx - 3)},19 Q${f(sx)},16 ${f(sx + 2)},19 Q${f(sx)},26 ${f(sx - 2)},28Z" fill="#F3CE7C" opacity=".8"/>
  </g>`;
}

function scallops(r, x0, y0, w, h, rows, cols, color, op = 0.55) {
  let s = "";
  for (let j = 0; j < rows; j++) {
    const n = cols - Math.abs(j - rows / 2.4) * 0.6;
    for (let i = 0; i < n; i++) {
      const rw = w * (1 - Math.abs(j - rows * 0.4) / rows * 0.7);
      const x = x0 + (w - rw) / 2 + ((i + (j % 2) * 0.5) / n) * rw, y = y0 + (j / rows) * h;
      s += `<path d="M${f(x - 7)},${f(y)} Q${f(x)},${f(y + 10)} ${f(x + 7)},${f(y)}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" opacity="${op}"/>`;
    }
  }
  return s;
}

function foldedWing(side) {
  // side -1 = left, 1 = right; drawn for the left then mirrored
  let fe = "";
  const rows = [[150, 26, 5], [182, 30, 5], [214, 30, 4], [244, 26, 3]];
  for (const [y, len, n] of rows) {
    for (let i = 0; i < n; i++) {
      const x = 50 + i * 11 + (y - 150) * 0.1;
      fe += `<path d="M${x - 8},${y} Q${x - 9},${y + len} ${x},${y + len + 8} Q${x + 9},${y + len} ${x + 8},${y}Z" fill="${i % 2 ? AM.blue : "#27437A"}" stroke="${P.starSilver}" stroke-opacity=".38" stroke-width="1.1"/>`;
    }
  }
  const g = `<clipPath id="wc"><path d="M70,122 C38,140 30,200 40,250 C46,276 58,292 70,298 C92,270 104,200 100,140Z"/></clipPath>
    <path d="M70,122 C38,140 30,200 40,250 C46,276 58,292 70,298 C92,270 104,200 100,140Z" fill="url(#awing)"/><g clip-path="url(#wc)">${fe}</g>
    <path d="M44,246 C50,274 60,290 70,298" fill="none" stroke="${P.starSilver}" stroke-width="1.6" opacity=".5"/>`;
  return side < 0 ? g : `<g transform="translate(260,0) scale(-1,1)">${g}</g>`;
}

function talons(x, y, k = 1) {
  let s = "";
  for (const dx of [-9, 0, 9]) s += `<path d="M${x + dx * k - 4 * k},${y - 12 * k} Q${x + dx * k},${y - 16 * k} ${x + dx * k + 4 * k},${y - 12 * k} L${x + dx * k + 3.4 * k},${y - 2 * k} Q${x + dx * k},${y + 2 * k} ${x + dx * k - 3.4 * k},${y - 2 * k}Z" fill="#D79A3C"/><ellipse cx="${x + dx * k}" cy="${y - 1.5 * k}" rx="${2.2 * k}" ry="${2 * k}" fill="#5B4630"/>`;
  return s;
}

function amaruPerch() {
  const r = rng(11);
  const body = `
  <ellipse cx="130" cy="300" rx="70" ry="14" fill="url(#aglow)"/>
  <g filter="url(#rim)">
    <!-- tail -->
    <path d="M104,262 L98,312 Q110,318 118,306 L122,312 Q130,320 138,312 L142,306 Q150,318 162,312 L156,262Z" fill="#162444"/>
    <path d="M118,280 L118,306 M142,280 L142,306" stroke="${P.starSilver}" stroke-width="1.2" opacity=".35"/>
    <ellipse cx="130" cy="202" rx="80" ry="98" fill="url(#abody)"/>
    <!-- chest -->
    <path d="M130,128 C174,134 184,210 166,262 C154,290 106,290 94,262 C76,210 86,134 130,128Z" fill="url(#achest)"/>
    ${scallops(r, 92, 158, 76, 118, 9, 6, AM.blue, 0.5)}
    ${foldedWing(-1)}${foldedWing(1)}
    ${flecks(r, 60, 34, 130, 192, 160, (x, y) => (x < 98 || x > 162) && ((x - 130) ** 2) / (74 * 74) + ((y - 202) ** 2) / (92 * 92) < 1)}
    ${talons(110, 312)}${talons(150, 312)}
    ${amaruHead({ x: 130, y: 92, k: 0.98, look: 0.2 })}
  </g>`;
  save("characters/amaru-perch.svg", spriteSvg(260, 320, AMARU_DEFS, body));
}

function fan(cx, cy, a0, a1, n, l0, l1, wdt, cols, rim = 0.4) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    const a = a0 + (a1 - a0) * t;
    const len = l0 + (l1 - l0) * Math.sin(t * Math.PI * 0.5 + 0.0001) ;
    const rad = (a * Math.PI) / 180;
    const mx = cx + Math.cos(rad) * len * 0.5, my = cy + Math.sin(rad) * len * 0.5;
    s += `<ellipse cx="${f(mx)}" cy="${f(my)}" rx="${f(len * 0.5)}" ry="${f(wdt)}" fill="${cols[i % cols.length]}" stroke="${P.starSilver}" stroke-opacity="${rim}" stroke-width="1.1" transform="rotate(${f(a)} ${f(mx)} ${f(my)})"/>`;
  }
  return s;
}

function amaruFly() {
  const r = rng(21);
  const prim = ["#1B2B50", "#233A68", "#1E3159"], cov = [AM.blue, "#36588F", AM.sky];
  const wing = (cx, cy, dir) => {
    // dir -1 = left wing. Angles measured for the left wing, mirrored for the right.
    const A = (a) => (dir < 0 ? a : 180 - a);
    return `${fan(cx, cy, A(172), A(232), 10, 130, 178, 15, prim)}
      ${fan(cx, cy, A(176), A(230), 8, 84, 116, 13, cov, 0.3)}
      ${fan(cx, cy, A(180), A(226), 6, 46, 66, 12, [AM.sky, AM.light], 0.25)}`;
  };
  const body = `
  <g filter="url(#rim)" transform="translate(0,26) rotate(-5 230 150)">
    <!-- tail fan -->
    ${fan(222, 186, 96, 150, 6, 58, 74, 10, prim)}
    ${wing(204, 146, -1)}${wing(262, 146, 1)}
    <ellipse cx="232" cy="166" rx="46" ry="52" fill="url(#abody)"/>
    <path d="M232,128 C262,134 268,186 254,208 C244,222 220,222 210,208 C196,186 202,134 232,128Z" fill="url(#achest)"/>
    ${scallops(r, 206, 150, 52, 62, 6, 5, AM.blue, 0.5)}
    ${talons(220, 224, 0.75)}${talons(246, 224, 0.75)}
    ${flecks(r, 26, 60, 30, 350, 120)}
    ${amaruHead({ x: 240, y: 112, k: 0.64, look: 0.7, rot: 4 })}
  </g>`;
  save("characters/amaru-fly.svg", spriteSvg(460, 280, AMARU_DEFS, body));
}

function amaruPortrait() {
  const r = rng(5);
  const defs = `${AMARU_DEFS}
  <radialGradient id="pbg" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#3B5B94"/><stop offset="1" stop-color="${P.midnight}"/></radialGradient>
  <clipPath id="pc"><circle cx="90" cy="90" r="82"/></clipPath>`;
  const body = `
  <circle cx="90" cy="90" r="86" fill="${P.candleGold}"/>
  <circle cx="90" cy="90" r="82" fill="url(#pbg)"/>
  <g clip-path="url(#pc)">
    ${flecks(r, 26, 8, 8, 164, 70)}
    <g filter="url(#rim)">
      <ellipse cx="90" cy="186" rx="76" ry="70" fill="url(#abody)"/>
      <path d="M90,132 C126,136 134,176 128,200 L52,200 C46,176 54,136 90,132Z" fill="url(#achest)"/>
      ${scallops(r, 58, 150, 64, 40, 4, 5, AM.blue, 0.5)}
      ${amaruHead({ x: 90, y: 88, k: 0.86, look: 0.2 })}
    </g>
  </g>
  <circle cx="90" cy="90" r="82" fill="none" stroke="${P.memoryIvory}" stroke-width="1.5" opacity=".6"/>`;
  save("characters/amaru-portrait.svg", spriteSvg(180, 180, defs, body));
}

function feather() {
  const r = rng(9);
  const defs = `
  <linearGradient id="fv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${AM.light}"/><stop offset=".5" stop-color="${AM.blue}"/><stop offset="1" stop-color="${AM.deep}"/></linearGradient>
  <linearGradient id="ft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.libraryGold}"/><stop offset="1" stop-color="${P.libraryGold}" stop-opacity="0"/></linearGradient>
  <radialGradient id="fg" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="${P.libraryGold}" stop-opacity=".35"/><stop offset="1" stop-color="${P.libraryGold}" stop-opacity="0"/></radialGradient>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>`;
  let barbs = "";
  for (let i = 0; i < 16; i++) {
    const t = i / 15, y = 18 + t * 104, x = 42 - Math.sin(t * 2.6) * 7;
    const w = 6 + Math.sin(t * Math.PI) * 19;
    barbs += `<path d="M${f(x)},${f(y)} Q${f(x - w * 0.6)},${f(y - 5)} ${f(x - w)},${f(y - 12)} M${f(x)},${f(y)} Q${f(x + w * 0.6)},${f(y - 6)} ${f(x + w)},${f(y - 13)}" fill="none" stroke="${i % 3 ? P.starSilver : P.libraryGold}" stroke-width="1" opacity="${i % 3 ? 0.35 : 0.6}" stroke-linecap="round"/>`;
  }
  let dots = "";
  for (let i = 0; i < 14; i++) dots += `<circle cx="${f(24 + r() * 34)}" cy="${f(16 + r() * 90)}" r="${f(0.7 + r() * 1.1)}" fill="${r() > 0.5 ? P.libraryGold : P.moonWhite}" opacity="${f(0.5 + r() * 0.5)}"/>`;
  const body = `
  <ellipse cx="40" cy="70" rx="38" ry="70" fill="url(#fg)"/>
  <path d="M44,6 C70,26 74,78 52,120 C48,128 42,130 38,124 C12,96 10,36 44,6Z" fill="url(#fv)"/>
  <path d="M44,6 C62,22 68,50 62,70 C58,40 52,22 44,6Z" fill="${P.starSilver}" opacity=".35"/>
  <path d="M44,6 C56,16 62,30 62,44 C50,40 40,30 36,16Z" fill="url(#ft)" opacity=".85"/>
  <path d="M30,84 l-10,4 l10,2 Z M58,96 l10,2 l-9,4Z" fill="${AM.deep}" opacity=".5"/>
  ${barbs}${dots}
  <path d="M45,10 C50,50 44,104 34,166" fill="none" stroke="${P.memoryIvory}" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M38,140 C36,150 35,158 34,166" fill="none" stroke="${P.candleGold}" stroke-width="3" stroke-linecap="round"/>`;
  save("objects/feather.svg", spriteSvg(80, 170, defs, body));
}

/* ------------------------------------------------------------------ */
/* Feeling medallions                                                  */
/* ------------------------------------------------------------------ */

function medallion(name, bg0, bg1, scene, extraDefs = "") {
  const defs = `
  <radialGradient id="bg" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="${bg0}"/><stop offset="1" stop-color="${bg1}"/></radialGradient>
  <radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF1C4"/><stop offset=".35" stop-color="${P.libraryGold}" stop-opacity=".75"/><stop offset="1" stop-color="${P.candleGold}" stop-opacity="0"/></radialGradient>
  <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P.libraryGold}"/><stop offset=".5" stop-color="${P.atticAmber}"/><stop offset="1" stop-color="${P.candleGold}"/></linearGradient>
  <filter id="b2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="b5" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  <clipPath id="c"><circle cx="85" cy="85" r="74"/></clipPath>${extraDefs}`;
  const body = `
  <circle cx="85" cy="87" r="80" fill="${P.midnight}" opacity=".3" filter="url(#b2)"/>
  <circle cx="85" cy="85" r="80" fill="url(#ring)"/>
  <circle cx="85" cy="85" r="74" fill="url(#bg)"/>
  <g clip-path="url(#c)">${scene}</g>
  <circle cx="85" cy="85" r="74" fill="none" stroke="${P.memoryIvory}" stroke-width="1.6" opacity=".55"/>
  <path d="M28,58 A62,62 0 0 1 84,22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".22"/>`;
  save(`ui/emo-${name}.svg`, spriteSvg(170, 170, defs, body));
}

const sparkle = (x, y, s, c = "#FFF6D8", o = 0.9) =>
  `<path d="M${x},${y - s} Q${x},${y} ${x + s},${y} Q${x},${y} ${x},${y + s} Q${x},${y} ${x - s},${y} Q${x},${y} ${x},${y - s}Z" fill="${c}" opacity="${o}"/>`;

function emotions() {
  // curious: a keyhole spilling gold light
  medallion("curious", "#3A5488", P.midnight, `
    <path d="M85,96 L20,190 L150,190Z" fill="${P.libraryGold}" opacity=".28" filter="url(#b5)"/>
    <circle cx="85" cy="78" r="44" fill="url(#gl)"/>
    <path d="M85,52 a17,17 0 0 1 9,31.4 L101,118 L69,118 L76,83.4 A17,17 0 0 1 85,52Z" fill="#FFF3C9"/>
    <path d="M85,52 a17,17 0 0 1 9,31.4 L101,118 L69,118 L76,83.4 A17,17 0 0 1 85,52Z" fill="none" stroke="${P.atticAmber}" stroke-width="3"/>
    ${sparkle(46, 50, 6)}${sparkle(126, 64, 5)}${sparkle(118, 122, 4, P.libraryGold)}${sparkle(50, 112, 3.5, P.libraryGold)}
    <circle cx="36" cy="84" r="1.6" fill="#fff" opacity=".8"/><circle cx="132" cy="98" r="1.4" fill="#fff" opacity=".8"/>`);

  // brave: a small lantern held steady in the dusk
  medallion("brave", "#5B6FB0", "#27345C", `
    <path d="M0,128 Q44,104 85,122 T170,116 L170,170 L0,170Z" fill="#1C2746"/>
    <path d="M0,142 Q60,124 110,140 T170,136 L170,170 L0,170Z" fill="#141C36"/>
    <circle cx="85" cy="78" r="52" fill="url(#gl)"/>
    <path d="M85,30 L85,44" stroke="${P.atticAmber}" stroke-width="3" stroke-linecap="round"/>
    <path d="M73,46 Q85,36 97,46Z" fill="${P.atticAmber}"/>
    <path d="M70,48 L100,48 L104,102 L66,102Z" fill="#FFF0BE" opacity=".92"/>
    <path d="M70,48 L100,48 L104,102 L66,102Z M85,48 L85,102" fill="none" stroke="${P.atticAmber}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M85,62 C95,74 94,88 85,92 C76,88 75,74 85,62Z" fill="${P.glowCoral}"/>
    <path d="M85,72 C90,79 89,88 85,90 C81,88 80,79 85,72Z" fill="#FFF6D8"/>
    <path d="M62,102 L108,102 L104,110 L66,110Z" fill="${P.atticAmber}"/>
    ${sparkle(40, 56, 4)}${sparkle(134, 50, 5)}<circle cx="126" cy="90" r="1.5" fill="#fff"/><circle cx="34" cy="92" r="1.3" fill="#fff"/>`);

  // nervous: a small moth fluttering near a light
  medallion("nervous", "#A493D6", "#5A4A94", `
    <circle cx="112" cy="58" r="34" fill="url(#gl)"/>
    <circle cx="112" cy="58" r="8" fill="#FFF6D8"/>
    <path d="M30,140 C44,118 30,104 52,98 C70,93 62,116 74,104" fill="none" stroke="${P.moonWhite}" stroke-width="2.2" stroke-dasharray="1 7" stroke-linecap="round" opacity=".8"/>
    <g transform="translate(78,98) rotate(-24)">
      <path d="M0,0 C-10,-26 -38,-26 -36,-6 C-35,6 -14,8 0,0Z" fill="${P.moonWhite}"/>
      <path d="M0,0 C10,-26 38,-26 36,-6 C35,6 14,8 0,0Z" fill="#E4DDF3"/>
      <path d="M0,0 C-8,8 -26,20 -24,8 C-23,2 -10,0 0,0Z" fill="#D5CBEF"/>
      <path d="M0,0 C8,8 26,20 24,8 C23,2 10,0 0,0Z" fill="#C9BDE8"/>
      <circle cx="-20" cy="-10" r="4" fill="${P.softViolet}" opacity=".6"/><circle cx="20" cy="-10" r="4" fill="${P.softViolet}" opacity=".6"/>
      <ellipse cx="0" cy="0" rx="3.4" ry="11" fill="#4A3C7A"/>
      <path d="M-1,-10 q-5,-9 -9,-9 M1,-10 q5,-9 9,-9" fill="none" stroke="#4A3C7A" stroke-width="1.4" stroke-linecap="round"/>
    </g>
    <path d="M40,70 q4,-5 8,0 M124,116 q4,-5 8,0 M46,124 q3,-4 6,0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>`);

  // happy: a warm sun rising over soft hills
  let rays = "";
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI, c = Math.cos(a), s = Math.sin(a);
    rays += `<path d="M${f(85 + c * 44)},${f(104 + s * 44)} L${f(85 + c * (58 + (i % 2) * 10))},${f(104 + s * (58 + (i % 2) * 10))}" stroke="#FFF1C4" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;
  }
  medallion("happy", "#F7CE86", P.glowCoral, `
    <circle cx="85" cy="104" r="70" fill="url(#gl)"/>
    ${rays}
    <circle cx="85" cy="104" r="34" fill="#FFE9A8"/>
    <circle cx="85" cy="104" r="34" fill="none" stroke="${P.candleGold}" stroke-width="3"/>
    <circle cx="76" cy="94" r="12" fill="#fff" opacity=".35"/>
    <path d="M0,118 Q40,96 85,114 T170,104 L170,170 L0,170Z" fill="#C9744F"/>
    <path d="M0,134 Q50,116 100,132 T170,126 L170,170 L0,170Z" fill="#A9573C"/>
    <path d="M36,128 q3,-8 6,0 M122,124 q3,-8 6,0 M78,140 q3,-7 6,0" fill="none" stroke="#FFE9A8" stroke-width="2" stroke-linecap="round" opacity=".7"/>`);

  // peaceful: a moon resting over still water
  medallion("peaceful", "#3F5F96", "#16203A", `
    <circle cx="85" cy="62" r="42" fill="${P.moonWhite}" opacity=".16" filter="url(#b5)"/>
    <circle cx="85" cy="62" r="24" fill="${P.moonWhite}"/>
    <circle cx="78" cy="56" r="5" fill="${P.starSilver}" opacity=".6"/><circle cx="93" cy="68" r="3.4" fill="${P.starSilver}" opacity=".6"/>
    <rect x="0" y="102" width="170" height="70" fill="#1B2A4C"/>
    <path d="M0,102 L170,102" stroke="${P.starSilver}" stroke-width="1.2" opacity=".5"/>
    <ellipse cx="85" cy="114" rx="22" ry="3.4" fill="${P.moonWhite}" opacity=".8"/>
    <ellipse cx="85" cy="124" rx="30" ry="2.6" fill="${P.moonWhite}" opacity=".5"/>
    <ellipse cx="85" cy="134" rx="20" ry="2.2" fill="${P.moonWhite}" opacity=".35"/>
    <ellipse cx="85" cy="144" rx="28" ry="2" fill="${P.moonWhite}" opacity=".22"/>
    <path d="M22,118 h22 M126,122 h24 M34,138 h16 M120,140 h18" stroke="${P.starSilver}" stroke-width="1.4" stroke-linecap="round" opacity=".35"/>
    ${sparkle(38, 44, 3.5, "#fff", 0.8)}${sparkle(132, 36, 3, "#fff", 0.7)}<circle cx="120" cy="70" r="1.3" fill="#fff"/><circle cx="48" cy="78" r="1.2" fill="#fff"/><circle cx="60" cy="30" r="1.1" fill="#fff"/>`);

  // something else: an open swirl of paint and a star waiting to be filled in
  medallion("other", "#F4EEE2", "#DCD2BF", `
    <path d="M85,85 m-6,0 a6,6 0 1 1 12,2 a14,14 0 1 1 -26,-6 a24,24 0 1 1 46,10 a36,36 0 1 1 -68,-16" fill="none" stroke="${P.softViolet}" stroke-width="9" stroke-linecap="round" opacity=".85"/>
    <path d="M46,76 a40,40 0 0 1 30,-30" fill="none" stroke="${P.dreamBlue}" stroke-width="9" stroke-linecap="round" opacity=".9"/>
    <path d="M113,92 a24,24 0 0 1 -18,16" fill="none" stroke="${P.glowCoral}" stroke-width="9" stroke-linecap="round" opacity=".9"/>
    <path d="M70,80 a14,14 0 0 1 14,-10" fill="none" stroke="${P.candleGold}" stroke-width="9" stroke-linecap="round"/>
    <path d="M122,116 l4.6,10 l11,1.2 l-8.2,7.4 l2.4,10.8 l-9.8,-5.6 l-9.8,5.6 l2.4,-10.8 l-8.2,-7.4 l11,-1.2Z" fill="#fff" fill-opacity=".6" stroke="${P.atticAmber}" stroke-width="2.4" stroke-linejoin="round" stroke-dasharray="4 3.4"/>
    <circle cx="44" cy="124" r="5" fill="${P.mossedEarth}" opacity=".8"/><circle cx="58" cy="136" r="3" fill="${P.dreamBlue}" opacity=".8"/><circle cx="128" cy="48" r="4" fill="${P.candleGold}"/>`);
}

/* ------------------------------------------------------------------ */

theoStand(); theoReach(); theoSit(); theoFloat(); theoSleep();
amaruPerch(); amaruFly(); amaruPortrait(); feather();
emotions();
