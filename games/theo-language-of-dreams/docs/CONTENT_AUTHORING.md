# Content authoring guide — The Dream Engine V0.1

All story content lives in `src/data/*.json`. Adding an animal, a number, a puzzle round or a whole
adventure is a data change. After editing, run `npm run typecheck` and play it (`npm run dev`).

## Three layers that must stay separate

| Layer | Journal heading | What goes here | Where it lives |
| --- | --- | --- | --- |
| Observable facts | **What I noticed** | True, checkable things about the animal or number | `animals[].facts`, `numbers[].mathFacts` |
| Cultural and symbolic ideas | **Stories people tell** | What *some* people or stories say, always as a possibility | `animals[].culturalSymbolism`, `dreamInterpretations`, `alternativeInterpretations`, `numbers[].culturalInterpretations` |
| Personal reflection | **What it means to me** | The child's own feeling, colour and picture | chosen in play, saved on the device |

Writing rules:

- Word symbolic lines as "Some people say…", "In many stories…", "Other people say…". Always include at least one plain alternative ("a dream horse is simply a picture of something you saw or love").
- Never state that a dream or a number predicts anything, and never give a number an unlucky or frightening meaning.
- **Never invent a source.** Leave `references` empty until a real, checked reference exists; record what has and has not been checked in `verificationStatus`.
- Short sentences a five-year-old can follow when read aloud. One idea per line.
- Amaru never shames, frightens or hurries. Amaru never names the child's feeling for them.
- Theo's father appears only through objects. Never show his face; never explain where he is.
- The gold-and-obsidian doorway and the navy-violet orb stay unexplained.

## Animals — `animals.json`

```jsonc
{
  "id": "horse",
  "displayName": "Black Horse", "shortName": "horse",
  "contentStatus": "complete",              // or "development-placeholder"
  "verificationStatus": "…what has been checked, by whom…",
  "assets": { "stand": "animal.horse.stand", "signature": "animal.horse.tap",
              "greet": "animal.horse.greet", "journalIllustration": "journal.illus.horse" },
  "sounds": { "step": "hoof", "voice": "nicker" },
  "facts": ["A horse's ears turn toward the thing it is listening to."],
  "culturalSymbolism": ["In many stories around the world, horses stand for freedom and long journeys."],
  "dreamInterpretations": ["Some people say…"],
  "alternativeInterpretations": ["Other people say…"],
  "emotionalThemes": ["patience", "curiosity", "trust"],
  "behavior": { "signature": { "action": "tap", "sound": "hoof", "ring": true }, "whenRushed": "steps back a little", "whenCalm": "comes closer" },
  "amaruDialogue": { "observe": "…line id…", "space": "…", "arrived": "…" },
  "references": []
}
```

An animal marked `development-placeholder` cannot be played and is shown in the Library only as a sleeping globe.
To finish one: write the three content layers, add its four images to `tools/assets.mjs` (or straight into the
manifest), set `contentStatus` to `complete`, then reference it from an adventure.

## Numbers — `numbers.json`

Each number 1–12 has `name`, `theme` (a provisional creative theme for this story world, flagged as such in
`themeStatus`), `mathFacts`, `culturalInterpretations`, a `visual` block and a `puzzleConfig`.
`patterns` maps repeating clock patterns (111, 222 … 1212) to a number; the bedside clock uses it
(three → 3:33). Only **Three** is complete.

## Adventures — `dreams.json`

```jsonc
{
  "id": "night-runner", "title": "The Night Runner", "status": "playable",
  "animalId": "horse", "numberId": "3", "environmentId": "meadow",
  "globe":      { "inner": "globe.inner.nightrunner", "position": [640, 320] },   // where it floats in the Library
  "invitation": { "sketchAsset": "obj.sketch.nightrunner", "line": "sketch.nightrunner" },
  "signature":  { "count": "$n", "gapMs": 1150 },                                  // the animal does its thing n times
  "clues": [ { "id": "birds", "type": "birds", "asset": "obj.bird", "line": "clue.birds" },
             { "id": "stars", "type": "stars", "asset": "obj.star", "line": "clue.stars" },
             { "id": "clock", "type": "clock", "line": "clue.clock" } ],
  "puzzles": ["find-groups", "follow-rhythm", "complete-pattern"],
  "regulation": { "rapidTapCount": 3, "rapidTapWindowMs": 1500, "baseRatePerSec": 0.02,
                  "quietRatePerSec": 0.045, "breathCycleBonus": 0.26,
                  "breathInMs": 4000, "breathOutMs": 5000, "breathCycles": 3 },
  "trace":   { "asset": "obj.trace.nightrunner", "line": "trace.found" },
  "journal": { "numberIllustration": "journal.illus.three" },
  "steps":   [ { "id": "feeling", "cycle": [1], "scene": "Attic", "hint": "hint.feeling" }, … ]
}
```

`"$n"` is replaced by the adventure's number everywhere it appears, so changing `numberId` to `"5"` gives five
hoof taps, five birds, a clock at 5:55 and puzzles about five. `steps` maps the adventure onto the twelve-beat
Dream Engine cycle listed in `cycle`; each step names its scene and its hint line.

**Regulation settings.** Calm always rises on its own (`baseRatePerSec`), faster while the child is quiet
(`quietRatePerSec`), and jumps with each finished breath (`breathCycleBonus`). Because it always rises, a child
who does nothing, cannot breathe to a rhythm, or taps a lot still reaches the animal. Keep it that way:
never set the base rate to zero. There is no breath holding; keep the out-breath a little longer than the in-breath.

To add an adventure: copy the block, give it a new `id`, a finished animal and number, a free `globe.position`,
and assets for the sketch, globe picture and trace. Remove the matching entry from `sleepingGlobes`.

## Puzzles — `puzzles.json`

- `find-groups`: `groups` of `{ "item": "<asset id>", "countOffset": 0 }`. Offset 0 means "a group of n"; other offsets are the gentle distractors.
- `rhythm`: `rounds` of `{ "beats": "$n", "gapMs": 800 }`. The child is asked for the **count**, never for timing, and a "show me again" button is always there.
- `pattern`: `symbols` plus `rounds` of `{ "repeats": 3, "blanks": [6, 7, 8] }` (positions in the repeated sequence).

All puzzles allow unlimited tries, give hints through the feather, and can be left at any time.

## Words — `dialogue.json`

`lines` are spoken; `labels` are short on-screen words.

```json
"clue.clock": { "speaker": "narrator", "text": "The clock says {clock}.", "audio": "narration/clue-clock.mp3" }
```

Placeholders: `{n}` 3, `{N}` Three, `{d}` three, `{clock}` 3:33, `{animal}` horse, `{k}` a running count.
Speakers: `narrator`, `amaru`, `theo`.

### Recorded narration

1. Record the line (for example with ElevenLabs, once a voice is approved) using the exact `text`.
   If a line uses placeholders, record one take per adventure or keep that line on the device voice.
2. Save it as MP3 or M4A in `public/assets/narration/`.
3. Add `"audio": "narration/<file>"` to the line.

The game plays the recording if present, otherwise the device's built-in voice, otherwise just shows the words.

### Music and sound

Music moods (`attic`, `bedroom`, `threshold`, `library`, `dream`) and every effect are generated in
`src/systems/AudioSystem.ts`. `public/assets/music/` and `public/assets/audio/` are reserved for composed
tracks and recorded effects; wiring file playback into `AudioSystem` is a small, isolated change (see Next milestones).

## Feelings — `emotions.json`

Six feelings (with an illustration and Amaru's reply), six colours, and the stamps offered on the drawing page.
Amaru's replies accept every feeling equally; "Nervous" is answered with the same warmth as "Brave".

## Places — `environments.json`

Each place lists its picture `layers` (asset id + plane), lamp `glows`, `particles`, day/night `variants`
and named `points` (where Theo stands, where the animal waits). Move a hotspot by editing its point; the art
and the game share one 1280×720 coordinate space.

## Pictures

See `ASSET_MANIFEST.md`. Replacing a picture is a one-line change in `public/assets/manifest.json`.
