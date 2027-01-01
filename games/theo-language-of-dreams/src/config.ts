/** Shared constants. The scene space is always 1280x720; RS only changes how sharply it is drawn. */
export const W = 1280;
export const H = 720;

const params = new URLSearchParams(location.search);
const px = Math.max(window.innerWidth, window.innerHeight) * Math.min(window.devicePixelRatio || 1, 2);
const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
/** Render scale: 1.5 on large sharp screens, 1 on phones and small tablets. */
export const RS = params.has("rs") ? Number(params.get("rs")) : px >= 1700 && !coarse ? 1.5 : 1;
/** End-to-end test mode shortens waits (never used in normal play). */
export const E2E = params.has("e2e");
export const T = (ms: number) => (E2E ? Math.max(30, ms * 0.12) : ms);

export const PALETTE = {
  atticAmber: 0xc98a3d, candleGold: 0xe3b95c, libraryGold: 0xf2d27a, dreamBlue: 0x4a6fa5,
  midnight: 0x1e2a44, softViolet: 0x8c78c9, moonWhite: 0xf2f5f7, memoryIvory: 0xe8e1d4,
  dustRose: 0x8e6e5a, mossedEarth: 0x73806b, starSilver: 0xc7d4e5, glowCoral: 0xe9947a,
  ink: 0x2a2233, deepNight: 0x141c30,
} as const;

export const CSS = {
  ivory: "#E8E1D4", gold: "#F2D27A", candle: "#E3B95C", midnight: "#1E2A44", ink: "#33283a", moon: "#F2F5F7", silver: "#C7D4E5",
};

export const FONT = { body: "Nunito, system-ui, sans-serif", display: '"Berkshire Swash", Georgia, serif' };

export const hex = (s: string) => parseInt(s.replace("#", ""), 16);
