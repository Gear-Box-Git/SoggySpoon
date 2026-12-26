# Music and sound

Everything heard in the game is original and made by the scripts in `tools/audio/`. There are no recordings, samples, sound fonts or
borrowed tunes, so there are no audio licences to list.

| Command | What it does |
| --- | --- |
| `npm run audio` | Remakes `assets/audio/` and `src/audio/tunes.ts` (python3 with numpy and scipy, ffmpeg with libopus and libvorbis; about 20 seconds) |
| `node tools/audio/check.mjs` | After a build: every file present, stems equal in length, no click where a loop joins, no clipping |
| `node tools/audio/play-check.mjs` | After a build: plays a level and checks that the band builds, the switches work and are saved |

- `tunes.py` holds the melodies and chords, `band.py` arranges them for five players, `synth.py` is the instruments, `sfx.py` the effects.

| Tune | Where | Title |
| --- | --- | --- |
| home | The boat | Kettle's On |
| wharf | Mallow Wharf | Mallow Wharf Shuffle |
| bend | Withy Bend | Willow Letting Go |
| lock | Lantern Lock | Lamp on the Lock Gate |
| kiln | Kiln Basin | The Fussy Potters |
| tunnel | The Long Tunnel | Half a Mile of Dark |
| frost | Frost Fair | Skates on the Cut |
| rush | Rush mode | Six Minutes to Opening |
| fest | Festivals | Bunting Hornpipe |

## Decisions where the design is silent

- The full tune for the last order adds ukulele, bells, a whistle in harmony, a shaker and a tambourine to the four named players.
- A new player comes in on the next beat, so serving an order never trips the rhythm.
- Chimes for serving, recipes, buttons and winning move to the key of the tune that is playing.
- Each regular has a small noise of their own when served. Nothing sounds scolding: a full board gets a rueful two-note shrug.
- The daily tub borrows the tune of the stop whose trick it uses.
- The bass has extra warmth in the middle of its range, because phone speakers cannot play its lowest notes.
- Loops are Opus with 0.08 s to spare at both ends. The player blends the join after decoding and only keeps the current tune in memory.
