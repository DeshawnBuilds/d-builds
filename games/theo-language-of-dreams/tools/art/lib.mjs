// Shared helpers for the temporary SVG illustration generators.
// Every file written here is a stand-in that final artwork replaces
// through public/assets/manifest.json — see docs/ASSET_MANIFEST.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const ASSETS = resolve(ROOT, "public/assets");

export const P = {
  atticAmber: "#C98A3D", candleGold: "#E3B95C", libraryGold: "#F2D27A",
  dreamBlue: "#4A6FA5", midnight: "#1E2A44", softViolet: "#8C78C9",
  moonWhite: "#F2F5F7", memoryIvory: "#E8E1D4", dustRose: "#8E6E5A",
  mossedEarth: "#73806B", starSilver: "#C7D4E5", glowCoral: "#E9947A",
  capRed: "#A3201F", skin: "#8A5A3C", skinShade: "#6E452D", skinLight: "#A8724E",
};

/** Environment layers: art coordinates equal scene coordinates (1280x720);
 *  the canvas overscans 64px left/right and 36px top/bottom for parallax. */
export function envSvg(defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-64 -36 1408 792" width="1408" height="792"><defs>${defs}</defs>${body}</svg>\n`;
}

/** Sprites: tight transparent canvas, viewBox 0 0 w h. */
export function spriteSvg(w, h, defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs}</defs>${body}</svg>\n`;
}

export function save(rel, svg) {
  const file = resolve(ASSETS, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, svg);
  console.log("wrote", rel, (svg.length / 1024).toFixed(1) + " KB");
}

/** Small deterministic random so regenerated art is stable. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
