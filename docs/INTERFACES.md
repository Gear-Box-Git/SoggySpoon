# How the parts fit together

`npm ci`, then:

| Command | What it does |
| --- | --- |
| `npm run dev` | Live build at http://localhost:5173 |
| `npm run build` | Finished web files in `dist/` (relative paths, no network use). `node tools/build.mjs --dev` adds dev helpers |
| `npm test`, `npm run typecheck` | Rules tests, types |
| `npm run verify` | A no-helper bot plays every level, daily tub, festival and Rush tub |
| `node tools/clarity.mjs` | Measures how well sunken food reads on a 360 x 640 phone |
| `npm run icons` | Re-renders `assets/icons` from the 3D models |

- `src/core/` is pure rules with no drawing: `game.ts` (one tub), `tub.ts` (water and food), `levels.ts`, `extras.ts` (daily, festivals, Rush), `economy.ts`.
- `src/render/` draws; `src/ui/` holds screens and words. `App` (`src/ui/app.ts`) owns the renderer, the save and the current `Screen`.
- **Screens.** `app.home(sheet?)` goes home, optionally with a sheet open: `map`, `book`, `yard`, `out` (daily tub), `fest`, `rush`, `set`. Tubs open with `app.level(n)`, `app.daily('2026-12-26')`, `app.festival(f, tub)`, `app.rush(tub)`. All four go through `App.start(spec)` and `PlayScreen`, whose `PlaySpec` has optional `clock` seconds, `onWin` and `onQuit`.
- **Outings.** `src/ui/modes/outings.ts` holds the daily tub, festivals and Rush: how each starts and ends, and the three-tab sheet. They pass `visiting: true`, which gives a tub its own saved place in `save.half` (newest four kept; the main level stays in `save.current`) and keeps its dishes out of the cookbook. None of them touches `save.buttons`. Results live in `save.daily`, `save.events`, `save.rush` (best medal) and `save.best` (best seconds).
- **Festival looks.** `src/render/festival.ts`, keyed by `PlayLook.extra`: scenery, colours, what drifts down, what covers the water, what the customers wear. `npm run icons` retakes the card pictures in `assets/outings`.
- **Save.** `src/save.ts`. One JSON object, version 1, missing fields filled from `fresh()`. `app.save` is live; call `app.keep()` after changing it. If `window.Shelf` exists (Android) it is used first: `load(): string`, `save(json)`, `buzz(ms)`; local storage is the fallback and mirror.
- **Back.** `window.goBack()` returns `false` when the player is on the bare home screen and the app may close; otherwise it has handled the press.
- **Pause and resume.** The page's `visibilitychange` event saves the tub and suspends sound. A WebView's `onPause` and `onResume` trigger it.
- **Sound.** `app.snd` (`src/audio/audio.ts`): `fx(name, rate?, volume?)`, `play(tune, players)`, `band(players)`, `duck(on)`, `setMusic(on)`, `soundOn`. Every call site is already in place. Files: `assets/audio/sfx/<name>.ogg` and `assets/audio/music/<tune>-<bass|spoons|accordion|clarinet|full>.ogg`. Tunes: `home wharf bend lock kiln tunnel frost rush fest`. How they are made and checked: `docs/AUDIO.md`. Missing files are silent, not errors.
