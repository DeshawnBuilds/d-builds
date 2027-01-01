// Particles, vignette, paper panel and small interface icons (temporary art).
import { P, spriteSvg, save, rng } from "./lib.mjs";

const radial = (id, stops) => `<radialGradient id="${id}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;

save("particles/glow.svg", spriteSvg(256, 256, radial("g", [[0, "#fff", 1], [0.25, "#fff", 0.55], [0.6, "#fff", 0.14], [1, "#fff", 0]]), `<circle cx="128" cy="128" r="128" fill="url(#g)"/>`));
save("particles/dust.svg", spriteSvg(32, 32, radial("g", [[0, "#fff", 1], [0.4, "#fff", 0.5], [1, "#fff", 0]]), `<circle cx="16" cy="16" r="16" fill="url(#g)"/>`));
save("particles/firefly.svg", spriteSvg(48, 48, radial("g", [[0, "#fff", 1], [0.18, "#fff", 0.9], [0.5, "#fff", 0.25], [1, "#fff", 0]]), `<circle cx="24" cy="24" r="24" fill="url(#g)"/>`));
save("particles/sparkle.svg", spriteSvg(64, 64, radial("g", [[0, "#fff", 0.9], [0.5, "#fff", 0.2], [1, "#fff", 0]]),
  `<circle cx="32" cy="32" r="20" fill="url(#g)"/><path d="M32 2 C33 24 40 31 62 32 C40 33 33 40 32 62 C31 40 24 33 2 32 C24 31 31 24 32 2Z" fill="#fff"/>`));
save("particles/ring.svg", spriteSvg(256, 256, `<filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>`,
  `<circle cx="128" cy="128" r="112" fill="none" stroke="#fff" stroke-width="10" opacity=".35" filter="url(#b)"/><circle cx="128" cy="128" r="112" fill="none" stroke="#fff" stroke-width="3.5"/>`));
save("particles/vignette.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1408 792" width="1408" height="792"><defs><radialGradient id="v" cx="50%" cy="48%" r="72%"><stop offset=".55" stop-color="${P.midnight}" stop-opacity="0"/><stop offset=".82" stop-color="${P.midnight}" stop-opacity=".34"/><stop offset="1" stop-color="#121a2e" stop-opacity=".72"/></radialGradient></defs><rect width="1408" height="792" fill="url(#v)"/></svg>\n`);

// Ivory paper panel with a deckled edge and quiet grain.
{
  const r = rng(7); const W = 980, H = 600, m = 14; let d = "";
  const edge = (x0, y0, x1, y1, n) => { let s = ""; for (let i = 1; i <= n; i++) { const t = i / n; const j = (r() - 0.5) * 5; s += `L${(x0 + (x1 - x0) * t + (y0 === y1 ? 0 : j)).toFixed(1)} ${(y0 + (y1 - y0) * t + (y0 === y1 ? j : 0)).toFixed(1)}`; } return s; };
  d = `M${m} ${m}` + edge(m, m, W - m, m, 40) + edge(W - m, m, W - m, H - m, 26) + edge(W - m, H - m, m, H - m, 40) + edge(m, H - m, m, m, 26) + "Z";
  let specks = ""; for (let i = 0; i < 260; i++) specks += `<circle cx="${(m + r() * (W - 2 * m)).toFixed(0)}" cy="${(m + r() * (H - 2 * m)).toFixed(0)}" r="${(0.5 + r() * 1.3).toFixed(1)}" fill="${r() > 0.5 ? P.dustRose : "#fff"}" opacity="${(0.05 + r() * 0.1).toFixed(2)}"/>`;
  save("ui/paper.svg", spriteSvg(W, H,
    `<linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4EEE2"/><stop offset=".6" stop-color="${P.memoryIvory}"/><stop offset="1" stop-color="#D9CDB8"/></linearGradient>
     <radialGradient id="w" cx="50%" cy="45%" r="70%"><stop offset=".6" stop-color="#C9A36a" stop-opacity="0"/><stop offset="1" stop-color="#A9824E" stop-opacity=".28"/></radialGradient>
     <filter id="s" x="-5%" y="-5%" width="110%" height="112%"><feGaussianBlur stdDeviation="7"/></filter><clipPath id="c"><path d="${d}"/></clipPath>`,
    `<path d="${d}" transform="translate(0 8)" fill="#141c30" opacity=".45" filter="url(#s)"/><path d="${d}" fill="url(#p)"/><g clip-path="url(#c)">${specks}<rect width="${W}" height="${H}" fill="url(#w)"/></g>`));
}

// Hand-drawn gold line icons.
const icon = (name, body) => save(`ui/icon-${name}.svg`, spriteSvg(64, 64, "",
  `<g fill="none" stroke="${P.libraryGold}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${body}</g>`));
icon("back", `<path d="M40 14 L20 32 L40 50"/><path d="M21 32 H50"/>`);
icon("next", `<path d="M24 14 L44 32 L24 50"/><path d="M43 32 H14"/>`);
icon("grownups", `<circle cx="22" cy="24" r="11"/><path d="M30 32 L52 54 M44 46 L50 40 M38 40 L43 35"/>`);
icon("again", `<path d="M48 22 A20 20 0 1 0 52 36"/><path d="M50 8 V23 H35"/>`);
icon("ear", `<path d="M14 32 Q14 24 20 24 Q26 24 26 32 Q26 40 20 40 Q14 40 14 32Z" fill="${P.libraryGold}"/><path d="M34 22 Q42 32 34 42"/><path d="M43 14 Q56 32 43 50"/>`);
icon("pencil", `<path d="M14 50 L18 38 L42 14 L50 22 L26 46 Z"/><path d="M36 20 L44 28"/>`);
icon("eraser", `<path d="M12 42 L34 18 L52 34 L38 50 H22 Z"/><path d="M26 28 L43 44"/>`);
