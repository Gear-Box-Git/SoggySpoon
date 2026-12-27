# The Soggy Spoon

A calm finding puzzle for Android phones and tablets. Dabs the mole runs a café from a leaky canal boat. Three customers wait at the hatch, everything they want is somewhere in a tub of water, and some of it has sunk.

Free and offline. No ads, purchases, lives or tracking, and the app never asks for internet access.

- 120 tubs over six stops: Mallow Wharf, Withy Bend, Lantern Lock, Kiln Basin, The Long Tunnel and Frost Fair
- 24 ingredients and 36 dishes to collect in the cookbook
- Six boat refits that change how the café works, and 20 extras for show
- A daily tub, festivals that stay open, and an optional timed Rush mode

## Run it

You need Node 22.18 or newer. The tools that look at the game also need Google Chrome.

```
npm ci
npm run dev      # play in a browser at http://localhost:5173
npm run build    # finished web files in dist/
```

## Put it on a phone or tablet

It needs Android 8 or later. [The Android app](docs/ANDROID.md) has the install steps, and how to build the APK with `npm run android`.

## Check it

| Command | What it proves |
| --- | --- |
| `npm run typecheck`, `npm test` | Types and rules |
| `npm run verify` | Every level can be finished with no helpers, and Chrome builds the same levels that were checked |
| `node tools/playthrough.mjs` | All 120 levels and six refits play through the real screens by touch, and saves survive a reload |
| `node tools/clarity.mjs` | Sunken food can be told apart on a 360 x 640 phone ([results](docs/clarity.json)) |
| `node tools/tilt-check.mjs` | Nothing outside shows through the tub at any tilt |
| `node tools/audio/check.mjs`, `node tools/audio/play-check.mjs` | Loops join cleanly, nothing clips, and the band joins one player at a time |

Run these one at a time: they share `dist/`.

## Find your way around

- [How the parts fit together](docs/INTERFACES.md)
- [Decisions the design left open](docs/DECISIONS.md)
- [Outings: daily tub, festivals and Rush](docs/OUTINGS.md)
- [Music and sound](docs/AUDIO.md)
- [The Android app](docs/ANDROID.md)

## Outside work used

Everything you see and hear was made for this game. The only outside pieces are:

| What | Licence |
| --- | --- |
| [three.js](https://threejs.org), drawing library | MIT |
| Cabin, typeface | SIL Open Font License 1.1 |
| Holtwood One SC, typeface | SIL Open Font License 1.1 |

Their licence texts are in `assets/licences` and ship inside the app. TypeScript, esbuild and Playwright are used to build and test, and are not part of the game.
