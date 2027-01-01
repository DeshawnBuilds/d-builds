// Render one or more SVGs stacked to a PNG for visual inspection.
//   node tools/art/preview.mjs out.png [--bg=#223] [--w=1408 --h=792] a.svg b.svg[@x,y[,scale]] ...
// Files are stacked in order. "@x,y,scale" places a sprite by its bottom-centre
// at scene coordinates (used to test sprites over environment layers).
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { readFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
const args = process.argv.slice(2);
const out = resolve(args.shift());
let bg = "#808890", W = 1408, H = 792; const items = [];
for (const a of args) {
  if (a.startsWith("--bg=")) bg = a.slice(5);
  else if (a.startsWith("--w=")) W = +a.slice(4);
  else if (a.startsWith("--h=")) H = +a.slice(4);
  else items.push(a);
}
const html = items.map((it) => {
  const [file, pos] = it.split("@");
  const svg = readFileSync(resolve(file), "utf8");
  const uri = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
  if (!pos) return `<img src="${uri}" style="position:absolute;left:0;top:0">`;
  const [x, y, s = 1] = pos.split(",").map(Number);
  return `<img src="${uri}" style="position:absolute;left:${x + 64}px;top:${y + 36}px;transform:translate(-50%,-100%) scale(${s});transform-origin:50% 100%">`;
}).join("");
mkdirSync(dirname(out), { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: W, height: H } });
await p.setContent(`<body style="margin:0;background:${bg};position:relative;width:${W}px;height:${H}px;overflow:hidden">${html}</body>`);
await p.waitForTimeout(300);
await p.screenshot({ path: out });
await b.close();
console.log("preview", out);
