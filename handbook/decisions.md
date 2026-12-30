# Decisions

Newest first within each group. Each one says what else was possible.

## Simulation

- **Cells, not agents.** People are densities on provinces. Agents would be livelier but far slower, and history at the scale of centuries needs thousands of years in minutes. The little walking figures on the map are only drawings.
- **Everything replays from seed and acts.** It gives share links, saves, rewinding and honest odds for free. The price is that a change to the laws changes old worlds, and that browser maths cannot be used.
- **Own maths functions.** Browsers may differ in the last bit of `Math.exp`, and one bit changes a history after a few centuries.
- **Knowledge lives on land, not in realms.** Conquering a place gets you its smiths. Losing it loses them. Dark ages came for free.
- **The Pantheon is part of the simulation,** not a layer on top, so that a game replays from its link.
- **Knowledge as bit masks.** Fast to compare and spread, with a ceiling of 64 techs.

## Game

- **Honest odds and honest consequences.** The Oracle runs the future. "What did my miracle change" compares worlds with and without it. Players notice when a game flatters them.
- **Prayers and plots** exist because the middle of the Pantheon was empty: power filled up and there was no obvious thing to do. A real problem somewhere on the map is the best prompt.
- **No tutorial.** Hints appear once, where they apply.

## Drawing

- **Raw WebGL, no map or game library.** The map is one shader, and a library would be larger than the game.
- **Icons are drawn in code.** No image files, and they can take a realm's colours.
- **Arms are inherited.** A realm that breaks away keeps its parent's sign on a new field, so families of realms can be seen.

## Project

- **Straight to `main`.** One author at a time, deploys take a minute, and the tests are quick.
- **Public repo named `palimpsest`, game named Elsewhen.** The first name was thought too obscure.
