// Single source of truth for the asset list.
//   node tools/assets.mjs
// writes public/assets/manifest.json (read by the game) and docs/ASSET_MANIFEST.md.
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const ENV = { w: 1408, h: 792, raster: 1, alpha: "see notes" };
// [key, file, w, h, layer, pose/notes, animation, prompt]
const rows = [];
const env = (key, file, layer, opaque, note, prompt) =>
  rows.push({ key, file: `environments/${file}`, w: ENV.w, h: ENV.h, raster: 1, kind: "env", layer, alpha: opaque ? "Opaque" : "Transparent PNG/WebP", pose: note, anim: "Static; the game adds parallax, light breathing and particles", prompt });
const spr = (key, file, w, h, layer, pose, anim, prompt, raster = 2) =>
  rows.push({ key, file, w, h, raster, kind: "sprite", layer, alpha: "Transparent PNG/WebP", pose, anim, prompt });

// ---- ENV-01 Attic
env("env.attic.far", "attic/far.svg", "1 Distant sky", true, "Seen only through the round window", "Warm late-afternoon sky with soft clouds and treetops, painterly, gentle haze.");
env("env.attic.back", "attic/back.svg", "2 Background structures", false, "Round window is a transparent hole at (900,235) r118", "Attic back wall: exposed rafters, low angled ceiling, shelves of old books, folded maps, father's pinned sketches on the right, round wooden window frame with transparent glass.");
env("env.attic.main", "attic/main.svg", "3 Primary environment", false, "Desk left, clear floor centre, crate right", "Attic floor and furniture: aged floorboards, worn patterned rug, wooden desk with lantern, chair, stacked trunks, small crate. Empty floor in the centre.");
env("env.attic.light", "attic/light.svg", "7 Atmosphere (additive)", false, "Sunbeam shafts only", "Soft golden sunbeam shafts falling from a round window down-left to the floor, on transparent, low opacity.");
env("env.attic.fg", "attic/fg.svg", "6 Foreground", false, "Edges only, centre empty", "Out-of-focus foreground framing: rafter corner, stack of books, chair back. Dark warm silhouettes with soft blur.");
// ---- ENV-02 Bedroom
env("env.bedroom.far.day", "bedroom/far.day.svg", "1 Distant sky", true, "Branch top edge y≈272, x 400..640", "Soft morning sky and a tree branch crossing a round window.");
env("env.bedroom.far.night", "bedroom/far.night.svg", "1 Distant sky", true, "Moon at (560,190)", "Peaceful night sky with stars and a bright moon.");
env("env.bedroom.back", "bedroom/back.svg", "2 Background structures", false, "Window hole (520,230) r112; photo wall; no father's face", "Child's bedroom wall with round window frame (transparent glass) and a wall of family photographs showing places, hands and backs only.");
env("env.bedroom.main", "bedroom/main.svg", "3 Primary environment", false, "Bed right, bedside table and lamp, shelf with glove and ball", "Bedroom floor and furniture: cosy bed with blanket and pillow, bedside table with lamp, low shelf with a baseball glove and ball, rug.");
env("env.bedroom.fg", "bedroom/fg.svg", "6 Foreground", false, "Edges only", "Out-of-focus foreground framing: blanket corner, toy-chest edge.");
// ---- ENV-03 Threshold
env("env.threshold.far", "threshold/far.svg", "1 Distant sky", true, "", "Weightless violet and midnight-blue sky full of soft stars and drifting golden motes.");
env("env.threshold.fg", "threshold/fg.svg", "6 Foreground", false, "Cloud wisps at the edges", "Soft luminous cloud wisps along the bottom and corners, on transparent.");
spr("obj.moon", "environments/threshold/objects/moon.svg", 720, 720, "3 Primary environment", "Huge moon, surface like water", "Game adds a slow shimmer and pulse", "An enormous glowing moon whose surface shimmers like still water, a doorway of light.", 1.25);
// ---- ENV-04 Library
env("env.library.far", "library/far.svg", "1 Architectural depth", true, "Distant gold-and-obsidian doorway at (1120,400)", "Celestial ceiling with constellations above shelves spiralling upward forever; far away a small doorway of gold and obsidian glows.");
env("env.library.back", "library/back.svg", "2 Background structures", false, "", "Towering spiral bookshelves and curving golden staircases, warm sourceless gold light, deep blue distance.");
env("env.library.main", "library/main.svg", "3 Primary environment", false, "Six-ring spiral floor centred (640,600); perch post top (190,380)", "Library floor with a six-ring spiral of sacred geometry inlaid in gold, balustrades, a perch post.");
env("env.library.fg", "library/fg.svg", "6 Foreground", false, "Edges only", "Foreground shelf edge and railing, softly out of focus.");
// ---- ENV-05 Meadow
env("env.meadow.far", "meadow/far.svg", "1 Distant sky", true, "", "Peaceful night sky, many soft stars, small moon, faint violet glow.");
env("env.meadow.back", "meadow/back.svg", "2 Background structures", false, "Horizon y≈400", "Layered distant mountains with silver mist along the horizon.");
env("env.meadow.main", "meadow/main.svg", "3 Primary environment", false, "Mossy stone top (170,520)", "Moonlit meadow of softly glowing grass with small flowers and a low mossy stone.");
env("env.meadow.fg", "meadow/fg.svg", "6 Foreground", false, "Bottom edge only", "Foreground grass blades and flowers, softly glowing tips.");
spr("obj.mist", "environments/meadow/objects/mist.svg", 1408, 320, "7 Atmosphere", "Band of silver mist", "Game drifts it sideways", "A long soft band of silver mist on transparent.", 1);
// ---- Interactive objects
spr("obj.box.closed", "objects/box-closed.svg", 300, 230, "4 Interactive objects", "Closed", "Swap to obj.box.open; game adds glint", "Father's old wooden box, closed, brass latch with a faint spiral, warm amber light.");
spr("obj.box.open", "objects/box-open.svg", 300, 300, "4 Interactive objects", "Open, same base position", "—", "The same wooden box with its lid open, papers and a warm glow inside.");
spr("obj.journal", "objects/journal.svg", 170, 130, "4 Interactive objects", "Closed, lying flat", "Game adds hover lift", "A leather-bound dream journal with a ribbon, lying on a rug.");
spr("obj.sketchbook", "objects/sketchbook.svg", 190, 120, "4 Interactive objects", "Open, lying flat", "—", "An open sketchbook with a pencil, lying on a desk.");
spr("obj.curtain", "objects/curtain.svg", 150, 330, "4 Interactive objects", "Hanging from the top edge", "Game sways it from the top", "A light gauze curtain catching warm sunlight.");
spr("obj.feather", "objects/feather.svg", 80, 170, "4 Interactive objects", "Upright", "Game floats and glints it", "A single owl feather, starlit deep blue with gold flecks and a silver rim.");
spr("obj.clock", "objects/clock.svg", 150, 110, "4 Interactive objects", "Blank dark display; the game draws the time", "—", "A small friendly bedside clock with an empty dark display.");
spr("obj.drawing.staircase", "objects/drawing-staircase.svg", 230, 300, "4 Interactive objects", "Pinned paper; top area empty for stars", "—", "Pencil drawing on ivory paper of an unfinished spiral staircase whose top fades into nothing.");
spr("obj.sketch.nightrunner", "objects/sketch-nightrunner.svg", 560, 400, "8 Interface (story view)", "Adventure: The Night Runner", "—", "Father's pencil sketch on ivory paper: a running horse above a meadow line, a six-ring spiral in one corner.");
spr("obj.trace.nightrunner", "objects/trace-nightrunner.svg", 200, 90, "4 Interactive objects", "Adventure trace", "Game pulses it softly", "Three faint glowing golden hoofprints on a wooden floor.");
spr("obj.bird", "objects/bird.svg", 72, 60, "4 Interactive objects", "Perched, side view", "Game hops it", "A small warm-coloured songbird, perched.");
spr("obj.star", "objects/star.svg", 64, 64, "4 Interactive objects", "—", "Game twinkles it", "A hand-drawn gold pencil star.");
spr("obj.globe.gold", "objects/globe-gold.svg", 200, 200, "4 Interactive objects", "Empty centre r≈62", "Game bobs it and adds glow", "A golden glass dream globe, luminous rim, empty centre for a miniature world.");
spr("obj.globe.sleeping", "objects/globe-sleeping.svg", 200, 200, "4 Interactive objects", "Dim, misty", "Game bobs it slowly", "A dim silver-blue glass globe with soft mist inside, asleep.");
spr("globe.inner.nightrunner", "objects/globe-inner-nightrunner.svg", 124, 124, "4 Interactive objects", "Circular miniature", "—", "Circular miniature of a moonlit meadow with a tiny black horse.");
spr("obj.orb.navy", "objects/orb-navy.svg", 70, 70, "4 Interactive objects", "—", "Game drifts it", "One small orb, navy with violet edges, quietly glowing.");
spr("obj.book.float.a", "objects/book-float-a.svg", 120, 80, "5 Characters and animals", "Open book", "Game floats it", "An open book floating, pages softly lit gold.");
spr("obj.book.float.b", "objects/book-float-b.svg", 120, 80, "5 Characters and animals", "Open book, other angle", "Game floats it", "An open book floating at another angle.");
// ---- Characters
const THEO = "Theo, eight-year-old Black boy, warm brown skin, large dark-brown eyes, thick coiled black curls, crimson forward-facing baseball cap with raised gold RYF, off-white crew-neck T-shirt, charcoal straight-leg jeans, gray canvas low-tops with white toe caps and laces";
spr("char.theo.stand", "characters/theo-stand.svg", 200, 400, "5 Characters", "Standing, 3/4 view facing right", "Idle breathing (game); future: blink, look", `${THEO}. Standing relaxed, curious expression, full body.`);
spr("char.theo.sit", "characters/theo-sit.svg", 240, 280, "5 Characters", "Sitting cross-legged, facing right", "Idle breathing (game)", `${THEO}. Sitting cross-legged in grass, calm, full body.`);
spr("char.theo.reach", "characters/theo-reach.svg", 260, 400, "5 Characters", "Standing, open hand offered to the right", "Idle breathing (game)", `${THEO}. Standing, gently offering an open hand, full body.`);
spr("char.theo.float", "characters/theo-float.svg", 360, 300, "5 Characters", "Weightless, drifting right", "Game drifts and bobs", `${THEO}. Floating weightless, arms out, wonder.`);
spr("char.theo.sleep", "characters/theo-sleep.svg", 300, 170, "5 Characters", "Asleep, head to the right, blanket to shoulders", "Slow breathing (game)", `${THEO}. Asleep on his side still wearing the cap, blanket to the shoulders.`);
const AMARU = "Amaru, ancient wise great owl, amber-gold eyes, cream facial disk, starlit deep-sky-blue feathers with moonlight gray, warm cream and golden amber accents, star-silver feather rims, calm and kind";
spr("char.amaru.perch", "characters/amaru-perch.svg", 260, 320, "5 Characters", "Perched, wings folded", "Idle breathing (game); future: blink, head turn", `${AMARU}. Perched, wings folded, full body.`);
spr("char.amaru.fly", "characters/amaru-fly.svg", 460, 280, "5 Characters", "Gliding right, wings spread", "Game glides it; future: wing cycle", `${AMARU}. Gliding with wings spread, side view.`);
spr("char.amaru.portrait", "characters/amaru-portrait.svg", 180, 180, "8 Interface (dialogue)", "Head and shoulders, round crop", "—", `${AMARU}. Head-and-shoulders portrait in a circle.`);
// ---- Animals
const HORSE = "A beautiful gentle black horse, near-black blue coat, dream-blue and star-silver rim light, flowing mane and tail, warm dark eye";
spr("animal.horse.stand", "animals/horse-stand.svg", 560, 440, "5 Animals", "Standing, side view facing left", "Future: idle loop (ear flick, tail)", `${HORSE}. Standing calmly, side view facing left, full body.`);
spr("animal.horse.tap", "animals/horse-tap.svg", 560, 440, "5 Animals", "Near foreleg lifted; same framing as stand", "Swapped with stand for each hoof tap", `${HORSE}. Same pose with one front hoof lifted to tap the ground.`);
spr("animal.horse.greet", "animals/horse-greet.svg", 560, 440, "5 Animals", "Head lowered and reaching; same framing", "—", `${HORSE}. Head lowered and reaching forward in greeting.`);
// ---- Journal
spr("journal.book", "journal/book.svg", 1100, 640, "8 Interface (journal)", "Open spread, blank pages", "—", "An open leather-bound journal seen from above, blank ivory pages with tactile paper grain.", 1.5);
spr("journal.page", "journal/page.svg", 520, 590, "8 Interface (journal)", "Single blank page", "Used for page turns", "One blank ivory journal page with paper grain.", 1.5);
spr("journal.illus.horse", "journal/illus-horse.svg", 380, 280, "8 Interface (journal)", "Illustration", "—", "Ink-and-wash journal study of a black horse, on transparent.");
spr("journal.illus.three", "journal/illus-three.svg", 380, 280, "8 Interface (journal)", "Illustration", "—", "Three expanding gold hoof rings and three small stars, ink and wash, on transparent.");
// ---- Counting items, symbols, emotions
for (const [k, d] of [["flower", "a small meadow flower"], ["stone", "a smooth warm stone"], ["book", "a small closed book"], ["hoofprint", "a golden hoofprint"]])
  spr(`item.${k}`, `objects/item-${k}.svg`, 72, 72, "8 Interface (puzzles)", "—", "—", `Small painted icon of ${d}, on transparent.`);
for (const k of ["star", "moon", "spiral"])
  spr(`sym.${k}`, `symbols/sym-${k}.svg`, 110, 110, "8 Interface (puzzles)", "—", "Game glows it", `A softly glowing ${k} on a rounded dark-blue tile with a gold rim.`);
for (const [k, d] of [["curious", "a keyhole spilling golden light"], ["brave", "a small steady flame held high"], ["nervous", "a moth fluttering near a light"], ["happy", "a warm rising sun"], ["peaceful", "a moon on still water"], ["other", "an open swirl of paint, unnamed"]])
  spr(`emo.${k}`, `ui/emo-${k}.svg`, 170, 170, "8 Interface (reflection)", "Round medallion", "Game pulses the chosen one", `Round painted medallion: ${d}. No face, no text.`);
// ---- Effects and interface
for (const [k, w, d] of [["glow", 256, "soft round glow"], ["dust", 32, "one soft dust mote"], ["sparkle", 64, "four-point glint"], ["firefly", 48, "one warm firefly light"], ["ring", 256, "thin golden ring"]])
  spr(`fx.${k}`, `particles/${k}.svg`, w, w, "7 Atmosphere", "White/gold on transparent; tinted by the game", "Particle", `Particle texture: ${d}.`, 1);
spr("fx.vignette", "particles/vignette.svg", 1408, 792, "7 Atmosphere", "Transparent centre, midnight-blue edges", "—", "Soft cinematic vignette, midnight blue, transparent centre.", 0.5);
spr("ui.paper", "ui/paper.svg", 980, 600, "8 Interface", "Ivory paper panel", "—", "A sheet of ivory paper with soft deckled edges and paper grain.", 1.25);
for (const [k, d] of [["back", "a small arrow pointing left"], ["grownups", "a small key"], ["again", "a circular replay arrow"], ["ear", "a listening ear / sound waves"], ["pencil", "a pencil"], ["eraser", "an eraser"], ["next", "a page-corner arrow pointing right"]])
  spr(`ui.icon.${k}`, `ui/icon-${k}.svg`, 64, 64, "8 Interface", "Gold line icon on transparent", "—", `Simple hand-drawn gold icon: ${d}.`);

const manifest = { version: 1, note: "Change 'file' (and 'type' to 'image' for PNG/WebP/JPG) to replace any asset. width/height are logical game pixels and must not change.", assets: {} };
for (const r of rows) manifest.assets[r.key] = { file: r.file, type: "svg", width: r.w, height: r.h, raster: r.raster, layer: r.layer, placeholder: true };
mkdirSync(resolve(ROOT, "public/assets"), { recursive: true });
writeFileSync(resolve(ROOT, "public/assets/manifest.json"), JSON.stringify(manifest, null, 1) + "\n");

const STYLE = "Stylized animated feature-film look, painterly picture-book richness, warm cinematic lighting, deep midnight-blue shadows, soft atmospheric perspective, child-height camera, emotional stillness. Palette: Attic Amber #C98A3D, Candle Gold #E3B95C, Library Gold #F2D27A, Dream Blue #4A6FA5, Midnight Blue #1E2A44, Soft Violet #8C78C9, Moon White #F2F5F7, Memory Ivory #E8E1D4, Dust Rose Brown #8E6E5A, Mossed Earth #73806B, Star Silver #C7D4E5, Glow Coral #E9947A. No text, no neon, no horror lighting, no generic fantasy castle.";
let md = `# Asset manifest — Theo and the Language of Dreams (V0.1)

Generated by \`node tools/assets.mjs\` — edit the table in that file, not this document.

Every picture in the game is looked up by **asset ID** in \`public/assets/manifest.json\`.
All ${rows.length} assets are currently **temporary SVG illustrations** drawn by the scripts in \`tools/art/\`.

## How to replace an asset

1. Export the final artwork at **2× the logical size** below (environment layers: 2816×1584; 1× also works).
   Use PNG or WebP with transparency where the table says so; JPG/WebP for opaque layers.
2. Save it in \`public/assets/…\` (any filename).
3. In \`public/assets/manifest.json\` set that asset's \`"file"\` to the new path, \`"type"\` to \`"image"\`,
   and \`"placeholder"\` to \`false\`. **Do not change \`width\`/\`height\`** — they are the size the game draws at.
4. Reload. No code changes. If a file is missing the game shows a soft stand-in shape and logs a warning.

Environment layers share one coordinate space: the image covers scene x −64…1344, y −36…756
(the visible frame is 1280×720; the extra margin is used for parallax). Object and character
sprites are anchored at the **bottom centre**. Positions live in \`src/data/environments.json\`.

Narration and music slots are described in CONTENT_AUTHORING.md (\`public/assets/narration/\`, \`public/assets/music/\`).

## Shared style prefix for generation prompts

> ${STYLE}

## Assets

| Asset ID | Filename | Logical size (export 2×) | Transparency | Environment layer | Pose / notes | Animation | Status | Recommended prompt (after the style prefix) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
`;
for (const r of rows) md += `| \`${r.key}\` | \`${r.file}\` | ${r.w}×${r.h} | ${r.alpha} | ${r.layer} | ${r.pose || "—"} | ${r.anim} | Temporary SVG | ${r.prompt} |\n`;
mkdirSync(resolve(ROOT, "docs"), { recursive: true });
writeFileSync(resolve(ROOT, "docs/ASSET_MANIFEST.md"), md);
console.log(rows.length, "assets");
