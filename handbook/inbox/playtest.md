# Playtest, interface pass

Walked through the title page, builder, Pantheon, Oracle, the gods mode, the daily challenge, the panels, the encyclopedia and the four natures, at 1280x800 and at 390x844. No page errors seen. Sound, real touch and speed on a real phone were not tested.

## Fixed

- A master dropped from the records led to an empty page. It now shows what the chronicle says.
- A gang's trades were a bare comma list.
- On a desktop the last four map layers could not be reached with a mouse.
- A phone had no way to replay, and the menu told it which keys to press.
- The encyclopedia's 21 buttons filled half a phone screen, and tabs could open part way down.
- Names around the alliance ring were cut off.
- The builder's six start buttons took three rows on a phone.
- Panel introductions ran in a narrow column. The list of stories could be added to favourites.
- Our own past showed made up tales about real towns.
- The daily challenge showed ". 704 years left."

## Not fixed, worst first

1. Our own past still makes things up about real peoples in the chronicle (real Earth, seed 7, year 300: "The Japanese have not met a stranger in living memory. Nothing new is made, and nobody misses it", and a like line about the Medes). Rule 7 forbids it. This is in `src/sim`.
2. Our own past gives real towns great works with invented names (same world: a "Silent Cathedral" at Harappa).
3. "Deed done: Babel" pops up on opening almost any late world, the real Earth included, though the player did nothing.
4. Old masters are pruned from the records while the chronicle still links to them (seed 7, year 1200: 161 lines carry such links).
5. On a phone the top of the screen is three rows of buttons, and the map gets little room once a sheet is open.
6. The names in the alliance ring are very small on a phone.

## Learned

Drive the engine with `window.elsewhen.start` and `select` to reach pages quickly, and paste screenshots into one sheet to check many at once.
