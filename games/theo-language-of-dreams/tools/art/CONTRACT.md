# Temporary illustration contract (V0.1)

Every illustration is an SVG written by a Node generator in `tools/art/` into
`public/assets/`. The game only knows asset keys (see `public/assets/manifest.json`),
so these are drop-in replaceable by final artwork.

## Rules for every SVG

- Self-contained: no `<image>`, no external refs, no scripts, no web fonts.
  Text only for the cap's "RYF" (`font-family="Georgia, serif"`, bold) — nowhere else.
- Painterly picture-book look: layered soft shapes, gradients, blurred glows
  (`feGaussianBlur`), gentle rim light. No hard black outlines, no crude
  rectangles, no emoji, no neon. Shadows are midnight blue, never black, never menacing.
- Palette: use `P` from `lib.mjs` (master palette) plus close tonal neighbours.
- Performance: each file under ~150 KB; at most 2 `feTurbulence` per file; blur
  filters need generous `x/y/width/height` so nothing clips.
- Use `rng(seed)` from `lib.mjs` for scatter so output is deterministic.
- Unique gradient/filter ids only need to be unique inside the file.

## Environment layers

`envSvg(defs, body)` — viewBox `-64 -36 1408 792`. **Art coordinates are scene
coordinates**: the visible frame is x 0..1280, y 0..720; paint out to the full
overscan (-64..1344, -36..756) because layers slide for parallax.
Layers stack far → back → main → (sprites) → fg. `far` is opaque; the others are
transparent where the layers behind must show.

Scene coordinates the game relies on (hotspots, sprite placement). Sprites are
placed by their **bottom-centre** unless stated.

### Attic (`environments/attic/`) — warm afternoon, Attic Amber / Candle Gold / Memory Ivory / Dust Rose Brown
- `far.svg` afternoon sky, soft clouds, treetops. Only seen through the window.
- `back.svg` back wall planks, low angled ceiling, exposed rafters, shelves of old
  books, rolled and folded maps, father's pinned sketches on the right wall
  (x 1090..1260, y 120..420: spiral staircase, six-ring spiral, map fragments).
  **Circular window**: transparent glass hole centre (900,235) radius 118, with a
  wooden frame and spokes drawn over it.
- `main.svg` aged floorboards (floor begins about y 520), worn rug, desk on the
  left (desk top surface y≈430, x 90..400) with a lantern at (130,360), a chair,
  stacked trunks, a small crate on the right whose top is at (1110,560).
  Keep clear floor at x 380..900, y 540..690.
- `light.svg` transparent layer with only the sunbeam shafts from the window
  falling down-left onto the floor near (620..860, 560..670). Drawn additive by
  the game, so paint soft gold with low alpha.
- `fg.svg` out-of-focus foreground framing at the edges only (a rafter top-left,
  book stack / glove bottom-right, chair back bottom-left). Centre stays empty.
- Game places: box at (760,610); Theo feet (545,625); journal on the rug (370,668);
  sketchbook on the desk (250,432); feather standing on the crate (1110,560);
  curtain top-centre at (1046,96).

### Bedroom (`environments/bedroom/`)
- `far.day.svg` morning sky; a tree branch crossing the window, its top edge at
  y≈272 spanning x 400..640 (birds perch on it between x 450..590).
- `far.night.svg` night sky, stars, moon at (560,190) r≈40.
- `back.svg` painted wall, **circular window** hole centre (520,230) radius 112
  with frame; wall of family photographs above the bed (x 820..1200, y 90..330) —
  frames show places and hands/backs only, **never the father's face**; empty wall
  space centred (230,250) where the game pins the staircase drawing (230x300).
- `main.svg` floor (from y≈560), rug, bed on the right (hotspot x 760..1230,
  y 400..640; pillow near (1090,450); headboard at the right end), bedside table
  (top y≈470, x 610..760) with a lamp whose shade centre is (655,395), a low
  shelf on the left (x 110..340, top y≈480) with a baseball glove and ball.
- `fg.svg` edge framing only (blanket corner / toy-chest edge / curtain).
- Game places: clock on the table bottom-centre (722,470); Theo asleep centred
  near (1030,470); Theo standing feet (420,660); night is a blue wash + lamp glow
  added by the game (paint the room in neutral warm daylight).

### Threshold (`environments/threshold/`)
- `far.svg` violet-to-midnight sky, stars, soft nebula haze.
- `fg.svg` cloud wisps along the bottom and corners.
- `objects/moon.svg` sprite 720x720: a huge moon whose surface shimmers like water.
  Game centres it at (760,330).

### Library (`environments/library/`) — Library Gold / Dream Blue / Midnight / Soft Violet
- `far.svg` celestial ceiling with constellations; shelves spiralling away
  upward; deep on the right at (1120,400) a small distant doorway of gold and
  obsidian (about 44x80), softly lit, unexplained.
- `back.svg` towering spiral bookshelves left and right, golden staircases.
- `main.svg` floor with a six-ring spiral of sacred geometry in perspective
  (ellipse centre (640,600), rx 420, ry 110), balustrades, a perch post whose top
  is at (190,380).
- `fg.svg` edge framing (shelf edge, railing).
- Keep x 250..1030, y 180..480 calm and fairly dark so golden globes read.
- Game places: globes hovering around (640,320), (400,300), (880,290), (290,440),
  (990,440); Amaru on the post (190,380); Theo feet (520,650).

### Meadow (`environments/meadow/`)
- `far.svg` peaceful night sky, stars, small moon, faint violet glow.
- `back.svg` distant mountains in layers, silver mist at the horizon (y≈400).
- `main.svg` softly glowing grass from y≈400 down, scattered flowers, a low
  mossy stone on the left whose top is at (170,520). Keep x 300..1100,
  y 380..620 open grass.
- `fg.svg` foreground grass blades and flowers along the bottom edge.
- `objects/mist.svg` sprite 1408x320, a drifting band of silver mist.
- Game places: animal far feet (930,455) at half size, near feet (800,610);
  Theo feet (400,650); Amaru on the stone (170,520).

## Sprites

`spriteSvg(w, h, defs, body)` — transparent, subject fills the box, feet/base on
the bottom edge centre. Sizes are logical pixels (the game rasterises at 2x).

| key | file | size | notes |
| --- | --- | --- | --- |
| obj.box.closed | objects/box-closed.svg | 300x230 | father's old wooden box, brass latch with a subtle spiral |
| obj.box.open | objects/box-open.svg | 300x300 | same box, lid open, papers and warm light inside; same base position |
| obj.journal | objects/journal.svg | 170x130 | closed leather dream journal, ribbon |
| obj.sketchbook | objects/sketchbook.svg | 190x120 | open sketchbook and pencil, lying flat |
| obj.curtain | objects/curtain.svg | 150x330 | light gauze curtain, hangs from its top edge |
| obj.clock | objects/clock.svg | 150x110 | bedside clock with a **blank dark display** (report its rect) |
| obj.drawing.staircase | objects/drawing-staircase.svg | 230x300 | father's unfinished spiral staircase, pencil on ivory, top fades out; leave x 40..190, y 24..90 empty for the game's stars |
| obj.sketch.nightrunner | objects/sketch-nightrunner.svg | 560x400 | pencil sketch on ivory paper: a running horse, a meadow line, a six-ring spiral in a corner |
| journal.book | journal/book.svg | 1100x640 | open journal spread, leather edges, tactile paper; pages blank |
| journal.page | journal/page.svg | 520x590 | one blank paper page (for page turns) |
| obj.moon | environments/threshold/objects/moon.svg | 720x720 | see Threshold |
| obj.mist | environments/meadow/objects/mist.svg | 1408x320 | see Meadow |
| obj.globe.gold | objects/globe-gold.svg | 200x200 | golden glass dream globe, empty centre (r≈62 at 100,100) |
| obj.globe.sleeping | objects/globe-sleeping.svg | 200x200 | dim silver-blue globe with mist inside |
| globe.inner.nightrunner | objects/globe-inner-nightrunner.svg | 124x124 | circular miniature: moonlit meadow, tiny horse |
| obj.orb.navy | objects/orb-navy.svg | 70x70 | one small navy-violet orb |
| obj.book.float.a / .b | objects/book-float-a.svg, -b.svg | 120x80 | open floating books |
| char.theo.stand | characters/theo-stand.svg | 200x400 | 3/4 view facing right, relaxed |
| char.theo.sit | characters/theo-sit.svg | 240x280 | sitting cross-legged, calm, facing right |
| char.theo.reach | characters/theo-reach.svg | 260x400 | standing, open hand held out to the right |
| char.theo.float | characters/theo-float.svg | 360x300 | weightless, arms out, drifting right |
| char.theo.sleep | characters/theo-sleep.svg | 300x170 | asleep on his side, cap still on, blanket to the shoulders (head to the right) |
| char.amaru.perch | characters/amaru-perch.svg | 260x320 | perched, wings folded, facing front-right |
| char.amaru.fly | characters/amaru-fly.svg | 460x280 | wings spread, gliding right |
| char.amaru.portrait | characters/amaru-portrait.svg | 180x180 | head and shoulders, round crop |
| obj.feather | objects/feather.svg | 80x170 | Amaru's feather, starlit blue with gold |
| emo.curious / brave / nervous / happy / peaceful / other | ui/emo-*.svg | 170x170 | illustrated round medallions (no faces needed, no emoji) |
| animal.horse.stand | animals/horse-stand.svg | 560x440 | black horse, side view **facing left**, blue-silver rim light, gentle |
| animal.horse.tap | animals/horse-tap.svg | 560x440 | same framing, near foreleg lifted to tap |
| animal.horse.greet | animals/horse-greet.svg | 560x440 | same framing, head lowered and reaching forward |
| journal.illus.horse | journal/illus-horse.svg | 380x280 | ink-and-wash journal illustration on transparent |
| journal.illus.three | journal/illus-three.svg | 380x280 | three hoof rings / three stars study |
| obj.bird | objects/bird.svg | 72x60 | small songbird, perched |
| obj.star | objects/star.svg | 64x64 | hand-drawn gold pencil star |
| item.flower / stone / book / hoofprint | objects/item-*.svg | 72x72 | small counting objects |
| sym.star / moon / spiral | symbols/sym-*.svg | 110x110 | glowing symbol tiles for the pattern puzzle |
| obj.trace.nightrunner | objects/trace-nightrunner.svg | 200x90 | three faint gold hoofprints |

## Locked character identities

**Theo** — eight-year-old Black boy; warm brown skin; large dark-brown expressive
eyes; thick tightly coiled black curls showing under and around the cap; crimson
red baseball cap, forward-facing, gold embroidered **RYF** on the front;
off-white crew-neck T-shirt; charcoal gray straight-leg jeans; gray canvas
low-top sneakers with white toe caps and white laces. Curious, gentle, quietly
brave. Child proportions (large head, about 4.5 heads tall).

**Amaru** — ancient wise great owl; amber-gold eyes; cream facial disk; starlit
deep-sky-blue feathers with moonlight gray, warm cream and golden amber accents;
star-silver feather rims. Calm and reassuring, never sharp or scary.

**Black horse** — beautiful, soft and kind; near-black blue coat with dream-blue
and star-silver rim light, flowing mane and tail, warm dark eye. Never menacing.

## Checking your work

```
node tools/art/<your-file>.mjs
node tools/art/preview.mjs tools/art/_preview/x.png [--bg=#1E2A44] layer1.svg layer2.svg sprite.svg@x,y,scale
```
Then look at the PNG and improve weak areas.
