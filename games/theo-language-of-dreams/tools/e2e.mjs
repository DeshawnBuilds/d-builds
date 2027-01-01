// End-to-end playthrough of The Dream Engine's first adventure.
//   node tools/e2e.mjs [--url http://localhost:5199/] [--touch] [--shots dir] [--verbose]
// Plays with real pointer input (mouse, or touch with --touch) aimed at the same
// targets keyboard users reach, then checks save persistence, replay and the console.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1] ?? true; };
const URL_BASE = arg("url", "http://localhost:5199/");
const TOUCH = process.argv.includes("--touch"), VERBOSE = process.argv.includes("--verbose");
const SHOTS = arg("shots", null);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: TOUCH ? { width: 1024, height: 768 } : { width: 1280, height: 720 }, hasTouch: TOUCH, isMobile: TOUCH });
const page = await ctx.newPage();
const problems = [];
page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));

const checks = [];
const check = (name, ok, note = "") => { checks.push({ name, ok }); console.log(`${ok ? "  ok  " : " FAIL "} ${name}${note ? ` — ${note}` : ""}`); };
const state = () => page.evaluate(() => {
  const { game, S } = window.__dream, c = game.canvas.getBoundingClientRect();
  return {
    scenes: game.scene.getScenes(true).map((s) => s.scene.key).filter((k) => k !== "HUD"),
    step: S.engine.step, busy: S.dialogue.busy, completions: S.engine.progress.completions, journal: S.save.data.journal.length, sketch: S.engine.flag('sketchFound'),
    items: S.focus.list().map((f) => { const b = f.bounds(); return { label: f.label, x: c.left + (b.centerX / 1280) * c.width, y: c.top + (b.centerY / 720) * c.height }; }),
  };
});
const open = async (query = "e2e") => { await page.goto(`${URL_BASE}?${query}`); await page.waitForFunction(() => window.__dream?.game.scene.getScenes(true).length > 1, null, { timeout: 20000 }); };
let shotN = 0;
const shot = async (name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${String(++shotN).padStart(2, "0")}-${name}.png` }); };
const press = async (item) => { if (VERBOSE) console.log("      tap:", item.label); if (TOUCH) await page.touchscreen.tap(item.x, item.y); else await page.mouse.click(item.x, item.y); };

/** What a child would reasonably tap next, most wanted first, for each part of the story. */
const ALWAYS = [/^Begin$|^Keep going$/, /^Place the /, /^Tap the hoof beat$/, /^A group of three$/, /^three$/i, /^Sit quietly$/, /^Breathe together$/, /^curious$/i, /^gold$/i, /^Close the journal$/];
const BY_STEP = {
  invitation: [/^Father's old box$/], sleep: [/go to sleep$/, /^Golden dream: /, /^The round window$/], dream: [/^Golden dream: /, /^The horse$/, /go to sleep$/],
  waking: [/^Birds outside/, /staircase drawing$/, /^The bedside clock$/], "return-sleep": [/go to sleep$/, /^Golden dream: /], return: [/^Golden dream: /, /^The horse$/],
  reflect: [/^The horse$/], trace: [/^Something golden/],
};
const seen = new Set();
async function play(until, label, limitMs = 240000) {
  const start = Date.now(); let lastKey = "", lastChange = Date.now(), last = null, tiles = 0, turn = 0;
  while (Date.now() - start < limitMs) {
    const s = await state();
    if (until(s)) return s;
    const key = `${s.step}|${s.scenes}|${s.items.map((i) => i.label)}`;
    if (key !== lastKey) {
      lastKey = key; lastChange = Date.now();
      if (VERBOSE) console.log(`    [${s.step}] ${s.scenes} :: ${s.items.map((i) => i.label).join(" | ")}`);
      const sk = `${s.step}-${s.scenes.join("+")}`;
      if (!seen.has(sk)) { seen.add(sk); await page.waitForTimeout(350); await shot(sk); }
    }
    if (Date.now() - lastChange > 25000) throw new Error(`stuck during "${label}" at step ${s.step} in ${s.scenes}: ${s.items.map((i) => i.label).join(" | ")}`);
    if (!s.busy) {
      let pick = null;
      const wants = [...ALWAYS, ...(BY_STEP[s.step] ?? [])];
      if (s.step === "waking") wants.push(wants.splice(wants.length - 3, 1 + (turn++ % 3))[0]);
      if (s.step === "invitation" && s.sketch) wants.push(/^The round window$/);
      for (const want of wants) { const m = s.items.filter((i) => want.test(i.label)); if (m.length) { pick = want.source.includes("Place the") ? m[tiles++ % m.length] : m[0]; break; } }
      if (pick && /old box/.test(pick.label) && s.sketch) pick = s.items.find((i) => /round window/.test(i.label)) ?? null;
      if (pick && !(last && last.label === pick.label && Date.now() - last.at < 450)) { await press(pick); last = { label: pick.label, at: Date.now() }; }
    }
    await page.waitForTimeout(140);
  }
  throw new Error(`timed out during "${label}"`);
}

try {
  await open();
  await shot("title");
  let s = await play((t) => t.scenes.includes("Attic") && t.step === "invitation" && !t.busy, "start");
  check("Game launches and the attic environment loads", true);
  s = await play((t) => t.step === "sleep", "invitation");
  check("Interactive objects respond; the box gives the invitation", true);
  s = await play((t) => t.scenes.includes("DreamWorld"), "falling asleep");
  check("A dream adventure begins", true);
  s = await play((t) => t.step === "waking", "first dream");
  check("Theo meets the animal in the dream", true);
  s = await play((t) => t.step === "puzzles", "waking clues");
  check("Waking clues are found", true);

  await open();
  s = await state();
  check("Progress survives a browser refresh", s.step === "puzzles", `step after reload: ${s.step}`);

  s = await play((t) => t.step === "return-sleep", "puzzles");
  check("All three puzzles can be completed", true);
  s = await play((t) => t.step === "return", "return to the dream");
  s = await play((t) => t.step === "reflect", "patience and approach");
  check("The patience (regulation) interaction works", true);
  s = await play((t) => t.step === "trace", "reflection");
  check("An emotion can be chosen", true);
  check("The journal gains an entry", s.journal === 1, `entries: ${s.journal}`);
  s = await play((t) => t.step === "complete", "trace in the attic");
  check("The attic keeps a golden trace and the adventure completes", s.completions === 1);
  await shot("complete");

  // Journal: turn to the picture page, draw a line and place a symbol with real pointer input.
  s = await play((t) => t.scenes.includes("Attic") && !t.busy && t.items.some((i) => i.label === "Dream journal"), "back in the attic");
  await press(s.items.find((i) => i.label === "Dream journal"));
  await play((t) => t.scenes.includes("Journal"), "open journal");
  for (let i = 0; i < 6; i++) {
    s = await state();
    if (s.items.some((x) => /^Picture page/.test(x.label))) break;
    const next = s.items.find((x) => x.label === "Turn the page"); if (next) await press(next);
    await page.waitForTimeout(900);
  }
  const canvas = s.items.find((x) => /^Picture page/.test(x.label));
  if (canvas) {
    if (TOUCH) {
      const cdp = await ctx.newCDPSession(page);
      const pt = (dx, dy) => ({ x: canvas.x + dx, y: canvas.y + dy });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pt(-90, -40)] });
      for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [pt(-90 + i * 20, -40 + i * 9)] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      await page.mouse.move(canvas.x - 90, canvas.y - 40); await page.mouse.down();
      await page.mouse.move(canvas.x + 70, canvas.y + 30, { steps: 8 }); await page.mouse.up();
    }
    await press(s.items.find((x) => x.label === "Stamp: star"));
    await page.waitForTimeout(200);
    await press({ label: "picture", x: canvas.x + 120, y: canvas.y - 80 });
    await page.waitForTimeout(300);
    await shot("journal-drawing");
  }
  const drawn = await page.evaluate(() => { const d = window.__dream.S.save.data.journal[0].drawing; return { strokes: d.strokes.length, points: d.strokes[0]?.p.length ?? 0, stamps: d.stamps.length }; });
  check("Journal: drawing and symbol placement are saved", !!canvas && drawn.strokes === 1 && drawn.points > 6 && drawn.stamps === 1, JSON.stringify(drawn));
  s = await state();
  await press(s.items.find((i) => i.label === "Close the journal"));
  s = await play((t) => t.scenes.includes("Attic") && !t.busy && t.items.some((i) => i.label === "Grown-ups area"), "close journal");

  // Grown-ups area: behind a two-second press-and-hold.
  await press(s.items.find((i) => i.label === "Grown-ups area"));
  await page.waitForSelector("#pa-hold");
  const hold = await page.locator("#pa-hold").boundingBox();
  await page.mouse.click(hold.x + 20, hold.y + 10);
  const quickTapOpens = await page.locator("#pa-close").count();
  await page.locator("#pa-hold").dispatchEvent("pointerdown");
  await page.waitForTimeout(2400);
  const opened = await page.locator("#pa-close").count();
  await shot("grown-ups");
  check("Grown-ups area opens only after press-and-hold", quickTapOpens === 0 && opened === 1);
  await page.locator("#pa-close").click();

  // Replay: out of the attic window, to bed, and back through the Library's golden globe.
  const BY = BY_STEP; BY.complete = [/^The round window$/, /go to sleep$/, /^Golden dream: /];
  s = await play((t) => t.step === "dream", "replay from the Library");
  s = await play((t) => t.step === "waking", "replay");
  check("The adventure can be replayed", s.completions === 1);

  // Patience: several quick taps are met gently, and never block progress.
  await page.evaluate(() => { const { S } = window.__dream; S.engine.setStep("return"); S.save.flush(); });
  await open();
  s = await play((t) => t.scenes.includes("DreamWorld") && t.items.some((i) => i.label === "Breathe together"), "return for patience check");
  const horse = s.items.find((i) => i.label === "The horse");
  await page.evaluate(() => { const f = window.__dream.S.focus, say = f.announce.bind(f); window.__said = []; f.announce = (t) => { window.__said.push(t); say(t); }; });
  for (let i = 0; i < 5; i++) { await press(horse); await page.waitForTimeout(90); }
  await page.waitForTimeout(500);
  const said = (await page.evaluate(() => window.__said)).join(" | ");
  await shot("space");
  check("Quick taps: Amaru offers space, without blame", /little space/i.test(said), said);
  s = await play((t) => t.step === "reflect", "arrive after rushing");
  check("Progress is never locked behind the patience moment", true);

  check("No critical console errors", problems.length === 0, problems.slice(0, 3).join(" / "));
} catch (e) {
  await shot("failure");
  check(String(e.message ?? e), false);
  if (problems.length) console.log(problems.slice(0, 5).join("\n"));
}
await browser.close();
const failed = checks.filter((c) => !c.ok).length;
console.log(`\n${checks.length - failed}/${checks.length} checks passed (${TOUCH ? "touch" : "mouse"})`);
process.exit(failed ? 1 : 0);
