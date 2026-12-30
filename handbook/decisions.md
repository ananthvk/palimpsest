# Decisions

Newest first within each group. Each one says what else was possible.

## Simulation

- **Cells, not agents.** People are densities on provinces. Agents would be livelier but far slower, and history at the scale of centuries needs thousands of years in minutes. The little walking figures on the map are only drawings.
- **Everything replays from seed and acts.** It gives share links, saves, rewinding and honest odds for free. The price is that a change to the laws changes old worlds, and that browser maths cannot be used.
- **Own maths functions.** Browsers may differ in the last bit of `Math.exp`, and one bit changes a history after a few centuries.
- **Knowledge lives on land, not in realms.** Conquering a place gets you its smiths. Losing it loses them. Dark ages came for free.
- **The Pantheon is part of the simulation,** not a layer on top, so that a game replays from its link.
- **Knowledge as bit masks.** Fast to compare and spread, with a ceiling of 64 techs.

- **The simulation knows nobody.** `src/sim` runs without a browser: no page, no drawing, no network. The owner asked for it so that it can be tested alone, or moved to a server one day. The linter and a second type check hold the line.
- **Every growth has a cost that grows faster.** See "Nothing should grow without a bound" in the log.

- **Many worlds at once, but one world on one core.** Whole futures are independent, so they are shared out among cores (`src/futures/`). One year of one world is not: about a hundred laws run in a fixed order, each reading what the one before it wrote, and none takes a tenth of the time (`scripts/laws-cost.ts`). Splitting it would mean shared memory, which needs special headers, and copying the world between cores several times a year, for a small gain. Making the laws cheaper gave more for less.

## Game

- **Honest odds and honest consequences.** The Oracle runs the future. "What did my miracle change" compares worlds with and without it. Players notice when a game flatters them.
- **Prayers and plots** exist because the middle of the Pantheon was empty: power filled up and there was no obvious thing to do. A real problem somewhere on the map is the best prompt.
- **No tutorial.** Hints appear once, where they apply.

## Drawing

- **Raw WebGL, no three.js.** Suggested by the owner and measured. The map is one triangle with one shader, so there are no meshes, cameras or materials for three.js to manage. Our whole page is about 145 kB compressed, so three.js would roughly double the download, and the same shader would run at the same speed. It would earn its place if the game gained true 3D scenes.
- **No Rust or WASM for now.** Measured with `scripts/profile.ts`: a year of a medium world takes 3 to 5 ms, in its own thread, so it never holds up the picture. The time is spread over some twenty functions with none above 13%, so there is no hot loop to move out. A rewrite of 200 kB of rules would buy perhaps twice the speed on the fastest setting only, and would cost a second language, a build chain and shared-memory copies. Reconsider if a world grows past about 60,000 provinces, or if the Oracle's futures need ten times more runs.
- **Where the time really goes** (`scripts/speed.mjs`, phone size, processor slowed four times): almost all of it is filling pixels, under 15% is our script. So the work goes into drawing fewer pixels less often: baked land while moving, cached figures, close-up scenery drawn with a margin and then slid, text widths remembered.
- **Icons are drawn in code.** No image files, and they can take a realm's colours.
- **Arms are inherited.** A realm that breaks away keeps its parent's sign on a new field, so families of realms can be seen.

- **Bred weights, not a neural network.** The rivals already list sensible moves, with the reasons on the map. What they lacked was judgement about which one now. 67 numbers can hold that, ship as text, run in no time and give the same answer in every browser. Training is offline (`scripts/breed.ts`). For now rivals do not learn from the player. A game must replay exactly from its link, so learning could only happen between games, with the learned numbers stored in the save. Whether to build that is still the owner's choice.

## Project

- **Straight to `main`.** One author at a time, deploys take a minute, and the tests are quick.
- **Public repo named `palimpsest`, game named Elsewhen.** The first name was thought too obscure.
