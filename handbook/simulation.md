# Simulation

A grid of provinces (176 by 110 on a medium world), one step per year, about 3 to 8 ms a step. State is flat typed arrays per cell, plus lists of realms, cultures, faiths, cities and wars.

## A year

`climate, people, disease, knowledge, decay of knowledge, custom, census, new peoples, belief, fading faiths, realms, new states, diplomacy, leagues, campaigns, towns, trade, marvels, wonders, late age, colours, names of ages, pantheon`. The order matters: weather, then hunger, then talk, then power.

## The laws, and what they lead to

| Law | Works on | Leads to |
| --- | --- | --- |
| Food | Soil, climate and techs set `cap`. People move toward room | Dense valleys, empty steppe, migrations |
| Knowledge | Techs live per cell in `k0`, `k1`. They start where many minds meet, spread by contact, and are lost where a place empties | Cores and backwaters, dark ages |
| Speech and custom | Drift `dx`, `dy` per cell, evened out by contact | Daughter peoples when a region drifts far enough |
| Belief | Passes between neighbours. Prophets need crowds, letters and trouble | World faiths, heresies along political borders |
| Solidarity | `asab` grows on hostile frontiers, decays at the comfortable centre | Marcher lords who overthrow old empires |
| Reach | Orders fade with travel time (`dist`) from the capital. Writing, roads, rail stretch it | Natural size of empires per age |
| Decay | `rot` grows with size and age | Every empire ends |
| Grudges | Opinions and claims are remembered. `core` says who a land thinks it belongs to | Feuds, revolts, restorations |

The player can scale seven of them in the Sandbox (`laws.ts`).

## Text about events

- `ev(w, kind, level, text, cell)`. Level 3 is history, 2 is news, 1 is local colour. The interface chooses what to show by level and speed.
- Links in text look like `[[p12|Kingdom of Vel]]`. Helpers: `P` realm, `V` city, `C` people, `F` faith.
- `fresh(w, lines)` picks the line that was used longest ago. Give it several truthful tellings. It compares lines with names and numbers removed.

## Tuning

Change one constant, then measure. Do not tune by feel on one seed.

| Tool | Tells you |
| --- | --- |
| `scripts/shape.ts <seed> <years> <shape>` | Size of the largest empires, turnover of borders, lifetimes |
| `scripts/history.ts <seed> <years>` | The chronicle. Read it. It finds problems numbers do not |
| `scripts/ages.ts <seeds> <years>` | When each age arrives, for the leader and for the last |
| `scripts/pantheon.ts <bot> <seeds>` | Whether skill wins the Pantheon. A passive player should lose, a good one win around year 550 to 870 |
| `scripts/playtest.ts <bot> <seeds>` | The same for the Oracle. Passive ends by chapter 3 or 4, smart reaches 5 to 7 |
| `scripts/powers.ts`, `ripple.ts` | Whether a power does anything. Measured against worlds without it |
| `scripts/worlds.ts`, `laws.ts` | Whether presets and sliders feel different |
| `scripts/fuzz.ts` | Broken states after random powers |
