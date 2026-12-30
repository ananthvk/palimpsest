# Architecture

```
main thread                               sim worker                         oracle worker
React panels (src/ui)                     src/sim.worker.ts                  src/oracle.worker.ts
engine.ts: the one Engine object, E  <->  owns the World, runs step(),  -->  runs many copies of the future
MapView: WebGL land + 2D canvas           sends frames and answers           for odds and "what did it change",
                                                                             shared out by src/futures/crew.ts
                                                                             among one to six helper workers
```

- There is no server. `vite build` makes static files.
- **`src/protocol.ts`** defines every message between threads. `Frame` is what the worker sends as time runs. Names ending in `V` are views of simulation objects. Names ending in `D` are details fetched for a panel with `ask`.
- **`E`** (`src/ui/engine.ts`) holds interface state: current frame, layers, selection, camera flights, notes. Components read it and re-render on `E.bump()`. It is also `window.elsewhen`, which the browser scripts use.
- **`archive.ts`** keeps the past for the timeline: changes every five years and a full copy every two centuries.
- **A world is `Save`**: config, list of acts, year, mode. `link.ts` packs it into a URL. Loading replays it.
- **Snapshots** (`src/sim/snapshot.ts`): the worker freezes the world now and then, so rewinding replays only a little.

## Where things are

| Path | What |
| --- | --- |
| `src/sim/step.ts` | One year, in order. Start here |
| `src/sim/types.ts` | The `World` and everything in it |
| `src/sim/core.ts` | Helpers: events `ev`, names for text, `fresh` (picks the least used line), `index` (recount realms) |
| `src/sim/create.ts`, `terrain.ts` | Making the planet and its first peoples. Biomes and resources |
| `src/sim/land.ts` | Climate, food, people, disease, knowledge, custom, belief |
| `src/sim/realm.ts`, `war.ts`, `politics.ts` | States, succession, towns, trade; wars and peace; leagues and revolutions |
| `src/sim/tech.ts` | The tree. Knowledge is two 32-bit masks per cell, so at most 64 techs |
| `src/sim/late.ts` | Councils, the last war, recovery, arks and the worlds they reach |
| `src/sim/marvels.ts`, `wonders.ts` | Golden ages, great minds, colonies; great works |
| `src/sim/powers.ts` | What a god can do |
| `src/sim/pantheon.ts`, `prayers.ts`, `pacts.ts`, `plots.ts` | The Pantheon game, inside the simulation so that it replays |
| `src/sim/language.ts` | Sound systems, daughter languages, names |
| `src/sim/naming.ts` | The habits of each tongue: how it builds names for countries and peoples, and how it bends borrowed ones |
| `src/sim/names.ts` | What countries are called at home and abroad, the word used in letters, and the tongue of trade |
| `src/game/` | Things built on top of the simulation: the Oracle, daily challenge, lore, creeds, ripple tests |
| `src/futures/` | Possible futures: one run (`runs.ts`), who does which (`crew.ts`), and the helper that does it |
| `src/render/gl.ts` | The land and borders, one shader. See below |
| `src/render/overlay.ts`, `folk.ts`, `armies.ts`, `detail.ts`, `night.ts` | Rivers, labels, town icons; people, carts and ships; hosts; close-up woods and houses; night |
| `src/render/skyline.ts` | City views |
| `src/ui/` | Panels. `App.tsx` is the frame and title page, `Inspector.tsx` the detail panel, `style.css` all styles |
| `scripts/` | Headless tools and bots. Each says how to use it in its first line |
| `tests/` | One file. Determinism, sanity over 2000 years, powers, links |

## The map shader

One triangle covers the canvas. For each pixel, `gl.ts` finds its province from a jittered grid, so borders are sharp at any zoom and a map mode is only a swap of two small colour textures.

There are two versions of the shader made from the same source:

- **Full.** Computes terrain noise for every pixel. Beautiful, heavy. Used when the picture is at rest.
- **Fast** (`#define FAST`). The land never changes, so it is drawn once into two textures (`BAKE`) and read back. Used while things move, on phones and slow graphics.

`uPx` is the size of a canvas pixel and is for smoothing edges. `uLine` is the size of a screen pixel and is for line widths. Mixing them up made borders fat on phones. `tId` has a second channel that says whether another realm is near, so most pixels skip the border search.

## Places to plug in

`ui/App.tsx` is only the frame. The title page is `Title.tsx`, the bars around the map `Bars.tsx`, the menu `Menu.tsx`, settings `Settings.tsx`, the timeline `Timeline.tsx` and `ui/timeline/`, powers and laws of nature `Powers.tsx`, the book of ages and chronicle `Books.tsx`. New systems add a file and one line to a list. The table is in [helpers.md](helpers.md).
