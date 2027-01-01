# Game design — Theo and the Language of Dreams (The Dream Engine V0.1)

## What it is

A quiet, replayable story adventure for children aged 5–8. It is built around one idea from the book:
*dreams are not things you chase, they are things you remember.* The child is never tested, timed,
scored or hurried. The places themselves are the menus.

## Who is in it

- **Theo**, eight, curious and gentle. Crimson cap with gold RYF, off-white tee, charcoal jeans, grey low-tops.
- **Amaru**, a starlit-blue owl with amber eyes. Calm, brief, never shames, frightens or pressures.
  "I do not give answers, Theo. I help you remember the ones inside your heart."
- **Theo's father** is present only through what he left: the box, the sketches, the staircase drawing.
  His face is never shown and his absence is never explained.

## The Dream Engine cycle

Every adventure walks the same twelve beats. The first adventure, **The Night Runner**, fills them like this:

| # | Beat | In The Night Runner | Where |
| --- | --- | --- | --- |
| 1 | Notice a feeling | "Theo felt a quiet tug." | Attic |
| 2 | Find an invitation | Father's box opens: a sketch of a running horse | Attic |
| 3 | Fall asleep | Out of the round window, to bed at 11:11 | Bedroom |
| 4 | Cross the threshold | Theo and Amaru fly past the moon | Threshold → Great Library |
| 5 | Meet a dream animal | A Black Horse across a misty meadow | Meadow |
| 6 | Notice its pattern | Three hoof taps, three gold rings; "How many?" | Meadow |
| 7 | Wake up | Morning light | Bedroom |
| 8 | Find the pattern awake | Three birds, three stars on Dad's drawing, the clock at 3:33 | Bedroom |
| 9 | Play with the pattern | Find the Groups, Follow the Rhythm, Complete the Pattern | Paper on the bedroom floor |
| 10 | Return to the dream | Choose how to say hello; breathe together or wait quietly | Meadow |
| 11 | Reflect | "How did you feel when you saw the horse?" and a colour | Meadow |
| 12 | Keep a trace | A journal entry; golden hoofprints appear on the attic rug | Attic |

A full play takes about 5–10 minutes. Afterwards the golden globe in the Library replays it.

## The signature mechanic: patience

On the return visit the horse stands far away. A calm meter fills **by itself**, a little faster when the child
is quiet, and in steps when they follow the breathing ring (three slow cycles, out-breath longer than in-breath,
no holding). At one third, two thirds and full, the horse walks closer and the meadow warms.

If the child taps the horse several times quickly, the horse takes a small step back and Amaru says
"Let's give our friend a little space," and the breathing ring appears as an offer. Nothing is lost.

Design commitments:

- The game never names the child's emotion and never treats tapping as a sign of one.
- No microphone, no camera, no sensors. Only taps and time.
- Two equal paths (breathe / wait and listen) plus simply doing nothing; none needs rhythm or speed.
- The horse always arrives. Progress is never held behind a performance of calm.

## Learning goals

- **Number sense:** counting to three, recognising a quantity in different arrangements, hearing a count, continuing a repeating pattern.
- **Noticing:** the same pattern appearing in different places.
- **Self-regulation:** experiencing that slowing down changes what happens next.
- **Emotional vocabulary:** choosing a word and a colour for a feeling, with no right answer.
- **Ways of knowing:** facts, stories people tell, and what something means to me are kept visibly apart.

## Symbolic content, stated plainly

Animal symbolism, number themes and dream meanings in this game are creative and cultural ideas offered as
possibilities. They are not science and they do not predict anything. Number themes are provisional inventions
for this story world. Facts about animals are simple and widely known but have not yet been reviewed by an
educator, and no sources are cited.

## Places

| ID | Place | Role | Light |
| --- | --- | --- | --- |
| ENV-01 | Attic | Hub: box, journal, sketchbook, window, feather | Warm amber afternoon |
| ENV-02 | Bedroom | Day: clues and puzzles. Night: the bed begins a dream | Morning / moonlit blue |
| ENV-03 | Threshold | Crossing between waking and dreaming | Violet night, great moon |
| ENV-04 | Great Library | Golden globes are playable dreams; sleeping globes are future ones | Midnight blue and gold |
| ENV-05 | Moonlit meadow | The Night Runner's dream | Silver-blue, warming to gold |

Each place is built from layered pictures (sky, background, main, objects, characters, foreground,
light, particles) that drift slightly with the pointer, with breathing light and dust or fireflies.
Reduced-motion mode removes drift and softens the rest.

## Interface rules

- Large targets (at least 92 px in the 1280×720 scene), glowing invitations, almost no reading required; every line is spoken or can be.
- No timers, lives, scores, streaks, leaderboards, shops, adverts, links out, accounts or chat.
- One helper, always in the same place: Amaru's feather.
- Wrong answers are "another chance to look", never an error state.
- A back arrow always leads somewhere safe.

## Grown-ups area

Behind a two-second press-and-hold: three volume sliders, device voice on/off, reduced motion, larger words,
progress summary, reset (with confirmation), learning objectives, an explanation of the symbolic content,
and the privacy statement: nothing leaves the device.

## Saving

One JSON record in `localStorage` (`soultech.dreamengine.v01`): story step and flags, clues and puzzles done,
journal entries with drawings, settings. No personal information is requested or stored. If storage is blocked
the game still works for the session.
