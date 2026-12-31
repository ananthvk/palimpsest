# Simulation

A grid of provinces (176 by 110 on a medium world), one step per year, about 20 to 40 ms a step with every law on. State is flat typed arrays per cell, plus lists of realms, cultures, faiths, cities and wars.

## A year

`YEAR` in `step.ts` is a list of laws, each with its key. The order matters: sky and ground first, then hunger, illness and knowledge, then new peoples and faiths, then states, courts and wars, then towns, work and trade, then beasts, magic and gods. A law that is switched off is skipped, and `odds` makes its chances rarer or likelier. All of them are in [laws.md](laws.md).

## The oldest laws, and what they lead to

Everything else stands on these eight.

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

## Standing still (`still.ts`)

A people can stop. Every ten years each people is checked for four causes: almost no contact with others (`alone`), a strict faith and closed minds (`creed`), full stores and quiet streets with an orderly people (`comfort`), or no copper and iron (`metal`). While it lasts they invent nothing and take in 7% of what neighbours know. It ends when its cause ends, when others rule them, by curiosity, or when a god inspires a genius there. A people that wakes learns fast for 80 years.

Clever peoples tire as well: each world first makes the next less likely for 260 years (`weary`), so the lead in invention moves around.

Expect 5 to 15 peoples to be still at any time, holding 0 to 35% of people, for 150 years at the median and up to a thousand. Measure with `scripts/still.ts`.

## The far end of the tree

Eras 9 (Orbital) and 10 (Stellar) follow space flight. The first land gets there around year 1500 to 1900, and usually has to survive the last war on the way. Sky shields make that war much rarer. Arks become `late.homes`: worlds that are heard from, grow up, and may one day be joined by the open door.

## How the systems hang together

A new law is worth most when it takes from one system and gives to another. The strongest threads so far:

- Climate gives food, food gives towns, towns need fuel and carts, and burning fuel changes the climate.
- Towns make waste, waste makes illness, illness makes healers and thinkers, and thinkers find what causes it.
- Trade makes rich roads, rich roads make bandits, bandits make forts and patrols, and those cost what trade earned.
- Farmers cut the woods on the hills, the rain takes the soil, the river lays it down between its dikes, and one day the river is higher than the town. It breaks out, takes the bridges, and may not come back. The town had grown rich because the boats stopped there.
- Belief makes gods, gods need belief, and a god with more than it can carry splits.
- Metals and herbs make things people want, and what people want is worth a war or a smuggler.
- Everything that grows has a cost that grows faster. Look for the bound before the law goes in.

## Why something happened

`src/sim/reasons/` notes the causes of large events at the moment they happen, as shares of the sum that decided it. `game/reasons.ts` puts each into a sentence. A new law that ends realms or starts wars should call `because` too. Never write a cause that was not in the sum.

## Text about events

- `ev(w, kind, level, text, cell)`. Level 3 is history, 2 is news, 1 is local colour. The interface chooses what to show by level and speed.
- Links in text look like `[[p12|Kingdom of Vel]]`. Helpers: `P` realm, `V` city, `C` people, `F` faith.
- `fresh(w, lines)` picks the line that was used longest ago. Give it several truthful tellings. It compares lines with names and numbers removed. `woven(w, a, b, c)` builds a line from parts, each picked from those that have rested longest, so ten and ten make a hundred.

## Tuning

Change one constant, then measure. Do not tune by feel on one seed.

| Tool | Tells you |
| --- | --- |
| `scripts/giants.ts '{"seed":1}' 3000` | Whether one realm ever swallows the world, century by century |
| `scripts/shape.ts <seed> <years> <shape>` | Size of the largest empires, turnover of borders, lifetimes |
| `scripts/history.ts <seed> <years>` | The chronicle. Read it. It finds problems numbers do not |
| `scripts/ages.ts <seeds> <years>` | When each age arrives, for the leader and for the last |
| `scripts/pantheon.ts <bot> <seeds>` | Whether skill wins the Pantheon. A passive player should lose, a good one win around year 550 to 870 |
| `scripts/playtest.ts <bot> <seeds>` | The same for the Oracle. Passive ends by chapter 3 or 4, smart reaches 5 to 7 |
| `scripts/powers.ts`, `ripple.ts` | Whether a power does anything. Measured against worlds without it |
| `scripts/worlds.ts`, `laws.ts` | Whether presets and sliders feel different |
| `scripts/still.ts` | Which peoples stand still, why, how long |
| `scripts/profile.ts`, `scripts/speed.mjs` | Where the time goes, in the simulation and on screen |
| `scripts/fuzz.ts` | Broken states after random powers |
| `scripts/stability.ts 1 2 1200` | Many worlds side by side: giants, silence, noise, repeated sentences, worlds that do not replay |
| `scripts/laws-cost.ts 1 1000 40` | What each law costs in time |
| `scripts/hash.ts 500 3` | Whether old worlds changed |
