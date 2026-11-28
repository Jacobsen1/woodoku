# woodoku
## Game hub (Module Federation)

woodoku is also a Module Federation remote for the game hub. `npm run build`
emits `build/remoteEntry.js`, exposing `./mount` (a `mount(el, ctx)` function
that returns an unmount function). `npm run preview` serves it with CORS on
port 5001. Set `VITE_BASE` to publish under a sub-path. The game still works
standalone at the same address.

### Daily challenge

When the hub starts the game from "Dagens utfordring" it passes `ctx.daily`
(`{ date, seed }`, hub SDK 0.3.0; read in `src/daily.ts` since the game pins
SDK 0.1.0). The pieces then come from `mulberry32(seed)` instead of
Math.random, so everyone gets the same pieces that day; "New game" replays
the daily. A "Daily <date>" badge shows, and scores are saved and listed with
the variant `daily-<date>`. Tests inject a daily as `window.__gameHubDaily`.
