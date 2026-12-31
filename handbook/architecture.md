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
- **Kept worlds** (`src/shelf.ts`): the page and the worker each put their half into the browser's IndexedDB, so a world opens where it was left. Small choices are in local storage through `remember` and `recall`. A world can be written to a file and read back.
- **`src/gate.ts`** makes a worker wait when a world needs the data of the real Earth, which is loaded only then.
- **The page keeps the chronicle, the worker does not.** An answer that needs events gets them with the question.
- **Deploying:** by hand, and only when the owner asks. `npm run deploy` builds on the machine it runs on and uploads `dist` to the Cloudflare Pages project `elsewhen`, which serves https://history.328080.xyz and https://elsewhen-dl7.pages.dev. Automatic builds from GitHub are switched off, so a push changes nothing on the live site. It needs Wrangler logged in to the owner's account.
- **Snapshots** (`src/sim/snapshot.ts`): the worker freezes the world now and then, so rewinding replays only a little.

## Where things are

`src/sim` knows nothing of the page and could run on a server. `src/game` reads a world and says something about it, without changing it. `src/render` draws. `src/ui` holds the panels. The linter keeps the arrows pointing one way: ui and render may read game and sim, game may read sim, sim reads nobody.

**The core of the simulation**

| Path in `src/sim` | What |
| --- | --- |
| `step.ts` | One year: the list of laws in order. Start here |
| `rules/list.ts` | Every law with its name, text, switch and numbers. [laws.md](laws.md) is written from it |
| `types.ts`, `core.ts` | The `World`, and helpers: events `ev`, names for text, `fresh` and `woven` (pick rested lines), `index` (recount realms) |
| `create.ts`, `terrain.ts`, `planet.ts`, `make.ts` | Making the planet and its first peoples |
| `land.ts`, `ground.ts`, `airs.ts`, `koppen.ts` | Food, people, disease, knowledge, custom and belief on the land. How hard ground is. Winds, rain and climate |
| `realm.ts`, `war.ts`, `politics.ts`, `unity.ts` | States, succession, trade. Wars and peace. Leagues. What holds large realms together or not |
| `tech.ts`, `nature.ts`, `deeptime.ts` | The tree of crafts (two 32-bit masks a cell, so at most 64). What a world is made of. How its life came to be |
| `language.ts`, `naming.ts`, `names.ts`, `letters.ts` | Sounds, words, names of countries, scripts |
| `powers.ts` | Everything a player can do to a world |
| `snapshot.ts`, `rng.ts`, `dmath.ts` | Freezing a world, chance, and sums that come out the same everywhere |
| `reasons/` | Why something happened: each large event keeps the shares of its causes, read off the sums that caused it |
| `tellings.ts` | Large tables of lines that several laws share |

**Systems.** Each is a folder or a file with one line in `step.ts` and one entry in `rules/list.ts`.

| Path in `src/sim` | What |
| --- | --- |
| `food/`, `energy/`, `waste/`, `economy/`, `metals/` | What is eaten and spoils, what is burnt, what is left over, what is worth something, what is dug and forged |
| `town/`, `building/`, `sprawl.ts`, `heights.ts`, `forts.ts` | Houses of each kind, styles from the place, megacities, towns under and above the ground, forts |
| `family/`, `court.ts`, `nobles.ts`, `intrigue.ts`, `rule.ts`, `statutes.ts`, `clergy.ts`, `councils.ts`, `risings.ts`, `grievances.ts`, `bending.ts` | Dynasties and marriage, courts, houses, plots, forms of rule, laws of the land, temples |
| `bands.ts`, `regions.ts`, `banners.ts`, `tactics.ts`, `raids.ts` | First bands, provinces, flags, ways of war, small fights |
| `outlaws/`, `vices.ts`, `learning/`, `art/`, `relics/`, `herbs/`, `ills/` | Crime, sins of the powerful, schools, art, legendary things, plants, illnesses and cures |
| `teachings.ts`, `thought/`, `heavens.ts`, `sky.ts` | What faiths ask, great turns of thought, stars and calendars |
| `rivers/` | Boats and canals (`canals.ts`), bridges and their kinds (`bridges.ts`, `bridge-kinds.ts`), months without a road (`seasons.ts`), mud, floods and new beds (`silt.ts`). `water.ts` answers questions about a river and changes nothing |
| `calamity/`, `accidents/`, `skies.ts`, `soil.ts`, `ruins.ts` | What goes wrong, and what stays behind |
| `divine/`, `pantheon.ts`, `prayers.ts`, `pacts.ts`, `plots.ts`, `minds.ts` | Gods that rise from belief (the newer heaven), and the four rival gods of the Pantheon game |
| `magic/`, `souls/`, `spirits/`, `after/`, `blood/`, `bloodline/`, `goingback.ts` | Powers beside nature, the dead, mixed blood, gifts that run in families |
| `beasts.ts`, `beastmind.ts`, `peoples.ts`, `morekinds.ts`, `creatures.ts`, `fantasy.ts` | Great beasts, and every kind of people |
| `machines/`, `late.ts`, `surfaces.ts` | Minds that are made, the last war, other worlds |
| `tellers.ts`, `bends.ts` | Who tells the history, and what a game mode bends. Both only turn the numbers of laws |
| `blocs.ts`, `spies.ts`, `companies/`, `traders/`, `classes/`, `flight/`, `trials/` | Alliances, spies, soldiers for hire, houses of trade, rich and poor, people who flee, courts |
| `journeys/`, `feasts/`, `games/`, `works.ts`, `placewords.ts`, `faithkinds.ts` | Travellers, feasts, games, what poets write about, names of towns, what kind of faith a place gives |
| `seams.ts`, `drowned.ts`, `around.ts` | What lies under the ground, towns under the sea, the way round the world |
| `annals.ts`, `ends.ts` | What happened in each town, how rulers die |
| `hooks.ts` | Calls that go against the order of the files. It imports nothing that runs |
| `real/`, `earth*.ts`, `fiction/` | The real Earth, and the three worlds from books |
| `lives/` | The people one follows. It reads the world and never changes it. `witness.ts` has the large events as one person sees them |

**Around it**

| Path | What |
| --- | --- |
| `src/game/` | Things read off a world: the Oracle, lore, creeds, story finder (`dramas/`), causes of an event (`reasons.ts`), two peoples compared (`pair.ts`), layers under a town (`dig.ts`). `answers.ts` lists what a panel can ask. Also names of waters (`waters.ts`), news and how fast it travels (`gazette/`, `tidings.ts`), what peoples say (`voices.ts`, `hearsay.ts`), creation myths (`myth/`), wars (`war/`), the guide for writers (`bible/`), and `living.ts`, which says when nothing may be made up |
| `src/futures/` | Possible futures: one run (`runs.ts`), who does which (`crew.ts`), and the helper that does it |
| `src/render/gl.ts` | The land and borders, one shader. See below |
| `src/ui/map/courses.ts` | The line of each route on the map: on the drawn river where it floats, over the bridge where it crosses |
| `src/render/overlay.ts`, `folk.ts`, `armies.ts`, `detail.ts`, `night.ts` | Rivers, labels, town icons, people, carts and ships, hosts, close-up woods and houses, night |
| `src/render/icons/` | The standard icons, baked onto one sheet by `npm run icons`. See [interface.md](interface.md) |
| `src/render/skyline.ts`, `plan.ts`, `city/` | Views of a city from the side, from above and at an angle. How a style becomes houses and towers: `city/roofing.ts`, `city/towers.ts` |
| `src/ui/` | Panels. `App.tsx` is the frame, `Inspector.tsx` the detail panel, `extra.tsx` the lists where new pages plug in, `builder/` the world builder |
| `scripts/` | Headless tools and bots. The first line of each says how to use it |
| `tests/` | Replaying, sane worlds, powers, pages, lives, futures, fiction, names, both kinds of heaven |

## The map shader

One triangle covers the canvas. For each pixel, `gl.ts` finds its province from a jittered grid, so borders are sharp at any zoom and a map mode is only a swap of two small colour textures.

There are two versions of the shader made from the same source:

- **Full.** Computes terrain noise for every pixel. Beautiful, heavy. Used when the picture is at rest.
- **Fast** (`#define FAST`). The land never changes, so it is drawn once into two textures (`BAKE`) and read back. Used while things move, on phones and slow graphics.

`uPx` is the size of a canvas pixel and is for smoothing edges. `uLine` is the size of a screen pixel and is for line widths. Mixing them up made borders fat on phones. `tId` has a second channel that says whether another realm is near, so most pixels skip the border search.

## Places to plug in

`ui/App.tsx` is only the frame. The title page is `Title.tsx`, the bars around the map `Bars.tsx`, the menu `Menu.tsx`, settings `Settings.tsx`, the timeline `Timeline.tsx` and `ui/timeline/`, powers and laws of nature `Powers.tsx`, the book of ages and chronicle `Books.tsx`. New systems add a file and one line to a list. The table is in [helpers.md](helpers.md).
