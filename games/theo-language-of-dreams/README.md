# Theo and the Language of Dreams

**The Dream Engine V0.1** · Soul-Tech Studios · Awakened Creators Universe · The Dream Series
A calm, browser-based story adventure for children aged 5–8, based on *The Boy Who Went Looking for a Dream*.

> Remember Your Future.

Theo finds a drawing in his father's old box, falls asleep, meets a Black Horse in a moonlit meadow,
notices the number three in his waking world, plays three small number puzzles, returns to the dream,
learns that patience brings the horse closer, and keeps what he found in his Dream Journal.

## Run it

Requires Node 20+.

```bash
cd games/theo-language-of-dreams
npm install
npm run dev        # http://localhost:5173
```

```bash
npm run build      # type-check + production build into dist/
npm run preview    # serve dist/ locally
```

`dist/` is a static site with relative paths: upload the folder to any static host, or open it from a sub-folder. There is no server, account, network call, analytics or advert.

```bash
npm run art        # regenerate the temporary SVG illustrations and the asset manifest
npm run test:e2e   # full automated playthrough (needs `npm run dev -- --port 5199` running, and Playwright)
npm run test:e2e -- --touch --shots ./shots
```

URL switches for testing: `?e2e` (fast waits, dialogue advances itself, no speech), `?rs=1|1.5|2` (render scale).

## How to play

- **Tap, click, or use the keyboard** (Tab / arrow keys to move, Enter / Space to choose). Nothing is timed.
- Glowing things can be touched. Tap the words to move on.
- **Amaru's feather** always gives a gentle hint.
- The **key** (top right) opens the grown-ups area after a two-second press-and-hold.

## Project layout

```
index.html              page shell, rotate hint, live region, grown-ups area mount
src/
  main.ts  config.ts  types.ts  style.css
  core/        services.ts (one shared set of systems), assets.ts (manifest loader)
  systems/     DreamEngine, AnimalSystem, NumberSystem, PuzzleSystem, RegulationSystem,
               EmotionSystem, DialogueSystem, AudioSystem, EnvironmentSystem,
               ProgressSystem, SaveSystem, FocusSystem
  scenes/      Boot, Title, Attic, Bedroom, DreamTransition, Library, DreamWorld,
               Puzzle, Journal, HUD (+ BaseScene)
  components/  InteractiveObject, ParallaxLayer, DreamOrb, OrbChoice, EmotionSelector,
               BreathingGuide, GuidanceFeather, ui
  puzzles/     FindGroupsPuzzle, RhythmPuzzle, PatternPuzzle
  ui/          ParentArea (HTML, outside the game canvas)
  data/        animals, numbers, dreams, puzzles, emotions, environments, dialogue (.json)
public/assets/  manifest.json + environments, characters, animals, objects, ui, fx,
                journal, narration/, music/, audio/
tools/          assets.mjs (manifest source), art/ (SVG generators), e2e.mjs
docs/           GAME_DESIGN.md, CONTENT_AUTHORING.md, ASSET_MANIFEST.md
```

Scenes never hard-code the horse or the number three: they ask the `DreamEngine` for the current
adventure's animal and number, and everything else follows from the JSON files.

## Feature checklist

| Area | Status |
| --- | --- |
| Attic hub: box, journal, sketchbook, round window, Amaru's feather | Done |
| Bedroom with day and night states; the bed starts dreams | Done |
| Threshold crossing and the Great Library with golden and sleeping globes | Done |
| Gold-and-obsidian doorway and navy-violet orb, present and unexplained | Done |
| Moonlit meadow dream, horse signature (three hoof taps, three gold rings) | Done |
| Waking clues: three birds, three stars on the drawing, clock at 3:33 | Done |
| Puzzles: Find the Groups, Follow the Rhythm, Complete the Pattern | Done |
| Patience mechanic: breathe together or wait quietly, quick taps met gently | Done |
| Reflection: six feelings, a colour, no right answer | Done |
| Dream Journal: three separate layers, page turns, drawing and symbols | Done |
| Golden trace left in the attic; replay from the Library | Done |
| Saving on the device (localStorage, in-memory fallback), survives refresh | Done |
| Procedural music, ambience and effects; separate volume controls | Done |
| Narration: recorded file per line → device voice → silent text | Done (no recordings yet) |
| Grown-ups area: sound, accessibility, progress, reset, objectives, content notes | Done |
| Reduced motion, larger words, keyboard play, screen-reader announcements | Done |
| 8-layer parallax environments, dust / fireflies, breathing light | Done |
| 12 animals and 12 numbers in the database | Horse and Three complete; the rest are flagged `development-placeholder` |
| Final artwork, recorded voices, composed music | Not yet: temporary SVG art and generated sound |

## Testing done

`tools/e2e.mjs` plays the whole cycle with real pointer events and passes 17/17 checks with both mouse
(1280×720) and touch (1024×768), against the dev server and the production build: launch, attic, objects,
dream start, encounter, clues, refresh persistence, three puzzles, patience, emotion, journal entry,
trace and completion, journal drawing and stamp, grown-ups gate, replay through the Library, quick-tap
response, and no console errors. Keyboard-only play was checked separately.

## Known limitations

- **All artwork is temporary** vector illustration made by scripts; see `docs/ASSET_MANIFEST.md` for the replacement list and prompts.
- **No recorded narration.** Lines are read by the device's built-in voice when one exists (quality varies by device; it can be switched off) and always shown as text.
- Music and effects are generated in the browser; they are placeholders for composed piano and cello.
- Only one adventure is playable. Eleven animals and eleven numbers are placeholders with no cultural content written.
- Animal facts are plain, widely known statements; **no sources are cited and none have been reviewed by an educator**. The `references` fields are intentionally empty.
- Tested in headless Chromium only. Not yet tried on real iPads, Android phones, Safari or Firefox, or with real children.
- Phones in portrait are asked to turn sideways; very small phones are playable but tight.
- Accessibility has had no formal audit. No claim of compliance with any children's-privacy or accessibility regulation is made; that needs a qualified review.
- The game bundle is about 1.6 MB of JavaScript (Phaser); fine on broadband, slower on weak connections.

## Next milestones

1. Replace hero art first: Theo poses, Amaru, the horse, the attic layers (manifest swap, no code).
2. Record Amaru and narrator lines and drop them into `public/assets/narration/`.
3. Playtest with 5–8 year-olds and an early-years educator; review facts and add real references.
4. Second adventure by data only (for example Butterfly and Five) to prove the engine.
5. Real-device pass: iPad Safari, Android Chrome, low-end phones; install-to-home-screen.
6. Composed score and recorded sound; a second language.
7. Privacy and accessibility review before any public release.
