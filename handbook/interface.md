# Interface

## Look

An atlas that is alive. The subject is maps and chronicles, so the material is paper, sea water and ink.

| Name | Value | For |
| --- | --- | --- |
| Ink | `#16313b` | Text, outlines, dark panels |
| Paper | `#eef3ef` | Buttons, light text |
| Sheet | `#e1eae6` | Panels |
| Sea | `#5f93a3` | Background |
| Teal | `#2b6f73` | Links, good news |
| Madder | `#a8324a` | War, warnings |
| Saffron | `#d9a322` | The one main action on screen |

Alegreya for names, years and titles. Alegreya Sans for everything else. Avoid cream backgrounds, uppercase labels, monospace for numbers, gradients and soft grey shadows.

## Pages that answer questions

- **Why.** Every large event has "Why it happened" with the share of each cause, and causes that are events themselves can be opened in turn (`ui/Reasons.tsx`).
- **Two peoples.** From a people's page, a neighbour beside it, row by row (`game/pair.ts` is a table of rows).
- **Under the town.** Layers of a city by age, with what was found in each, and the plan of any year (`game/dig.ts`).
- **Stories.** The dramas of a world, each with its cast and acts (`game/dramas/`).

## Layout

- The map fills the window. The timeline sits under it. Panels float at the sides.
- On a phone, panels become a sheet from the bottom, and the map stays usable above it.
- On a phone the maps and the panel buttons are one sliding row each, so that the map keeps the screen.
- Everything works with one finger. Hover only ever adds.

## Little figures

`src/render/folk.ts` puts towns, people, carts, ships and soldiers on the map, with a pale rim so they read on any colour. Towns change with what the place knows (huts, halls, castles, chimneys, towers, domes) and grow through four sizes. Carriers and soldiers follow the knowledge of the land they come from. Overlapping towns collapse to a dot until you zoom in.

**Icons are baked.** Every icon that looks the same in every world is drawn in code in `src/render/icons/drawings/`, by a script and not by the game. `npm run icons` paints them all once and writes `sheet.webp`, one picture with all of them, and `table.ts`, where each lies on it. The game copies them from there with `stamp` in `icons/sheet.ts`, one call for each. The drawings themselves are not part of the page.

- **To change or add one:** edit or add a line in `drawings/`, run `npm run icons`, commit the sheet and the table with it. The commit hook in `.githooks/pre-commit` does this by itself for whoever forgets, and stops the commit when it cannot. `npm install` switches it on. `npm run check` and `tests/icons.test.ts` fail when the sheet is older than the drawings.
- **Colours of realms.** The script draws each icon in black and in white. What differs is the part that takes a colour, and it lies on the sheet as a white shape. The game lays the colour over it the first time it is needed and keeps the result.
- **Outlines that must not shrink** (camps, forts, lairs) are baked at a few sizes, see `sizes.ts`.
- **What a world makes up itself** cannot be baked: plants, beasts, houses by people and climate. `woods.ts` and `wild.ts` draw each once and keep the picture. Lines, routes, names, waves and shoals are drawn as they are.

**Each map has its own icons.** `src/ui/map/signs.ts` is a table of the kinds and of the maps that show each by themselves. Ask `shows('ruins')` before drawing one, never which map is open. A new kind is one line there. The **Icons** button (`ui/Icons.tsx`) lets the player choose for each map, and the choice is kept with the settings. A map of one thing starts with little on it: the land itself, the climate and the like have only names.

**A press tells what the map shows.** `map/here.ts` gives one line for each map, used beside the pointer and as the title of the page of a place. `ui/Here.tsx` adds what else that map can say. A new map needs a line in the first and usually a part in the second. Without them a press opens the general page. On these maps a town is pressed on its dot or picture, not anywhere in its province.

`npx tsx scripts/views.mjs 5000 4,9,20 out.png` puts all maps of one late world on a sheet.

**Sheets.** Names, towns and places lie on the top sheet, which is drawn again only when the world, the view, a setting or the power in hand changes, or a city sways in view. Something new there that moves by itself belongs on the middle one. `node scripts/draws.mjs` counts what each sheet asks of the canvas.

## Motion

- Animate only `transform` and `opacity`, `ease-out` (`--ease`), under 300 ms. Nothing that is triggered by a key or many times a minute gets an entrance.
- Buttons answer a press with a small scale.
- Hover effects sit behind `@media (hover: hover)`.
- Reduced motion removes movement and keeps the information. The player's choice in Settings comes first, then the device's. In styles write `.calm .yours`, not a `prefers-reduced-motion` query. In drawings use `calm` from the scene, or `still()` from `ui/settings.ts`.

## Time

`ui/Timeline.tsx` handles the pointer, and `ui/timeline/` holds the rest: `span.ts` which years are in view (plain sums, tested), `bands.ts` the realms, `marks.ts` the signs of events, `paint.ts` the drawing. Scrolling zooms around the cursor. Shift and scroll, or the bar at the bottom, pans. A double press shows everything again. If the playhead was in sight when it moves by itself, the view goes with it. If the player had looked elsewhere, it stays.

`ui/pace.ts` has the limits, the slider's scale and the words for speeds, `ui/Speed.tsx` the controls. Any speed from 0.1 to 1000 years a second works. The usual is 8, and the last choice is kept. Do not compare speeds as if 2 were the slowest. Below one year a second the news of a year is spread through the year, and a thin line under the year shows it passing.

`node scripts/controls.mjs <url> <outdir> <wide|phone>` works all of this like a person would and says what broke.

## Settings

`ui/settings.ts` keeps the choices, `ui/Settings.tsx` shows them. A new switch is one line in `SWITCHES`, with a `group` for its heading. The panel needs no change. Text size is a zoom on what stands inside the panels (`ui/css/settings.css`). A panel of a new kind has to be added there. A canvas that reads the pointer must stay out.

## Writing

Say what a thing does in plain words. Buttons are a verb and an object. Errors say what is wrong and what to do. See the voice in [vision.md](vision.md).

## Outside guidance used

The owner pointed to two public skill collections, both MIT: `leonxlnx/taste-skill` (layout, restraint, copy) and `emilkowalski/skills` (motion, touch, phone details). Their advice is applied here. Their files are not copied into this repo, because the first installs a hook that runs its own script at the end of every turn, and both are written mainly for marketing pages and apps.

## Encyclopedia

`ui/Encyclopedia.tsx` is loaded only when opened. `render/life.ts` draws everything in it from the records in `nature`: plants by L-system or by curves, beasts as tubes along a spine with markings kept inside by drawing on a second sheet, stones as cut lumps and prisms, the world as a shaded ball. To see all of a world at once run `node scripts/plates.mjs 3 wild out.png beasts` (or `plants`, `rest`). To walk through the pages in the real game run `node scripts/pages.mjs`.

In the Sandbox every page is open. In Pantheon a page is written when your worshippers live where the thing is found, and in the Oracle when people who can write do. `game/pages.ts` looks every ten years and keeps the list in the browser. It never touches the simulation.

## City maps

`ui/CityMap.tsx` opens from a city's panel. `game/view.ts` collects the facts (`planIn`), `game/plan.ts` turns them into quarters, streets, walls and houses, `render/plan.ts` draws them. Quarters are Voronoi cells around points on a loose spiral. Streets are shortest paths along their edges to the real trading partners. Houses are quarters cut in half again and again. After the Renaissance new quarters snap to a grid. Look at nine at once with `node scripts/cities.mjs 7 2300 out.png`.

**What a quarter looks like** comes from `game/looks.ts`: style, material, and the age it was last built in. `render/city/roofing.ts` draws houses from it, `render/city/towers.ts` everything on a steel frame. A new roof, door, tower or pattern is a row in `sim/building/shapes.ts` and a case in those two files. A new material is a row in `sim/building/stuff.ts`, with `frame` when it can be stacked high. `node scripts/angles.mjs 42 900,1900 out.png` shows the same towns in several years, `node scripts/towers.mjs out.png` every kind of tower.
