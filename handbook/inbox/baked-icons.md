# Icons come from one baked picture
- The owner saw that the map draws its icons stroke by stroke and asked for them to be baked by a script. `npm run icons` paints 277 of them onto one sheet, and the map copies them from it. Icons in a realm's colour are put together once and kept. See interface.md.
- `scripts/draws.mjs` is new and counts calls to the canvas. It showed something larger: towns, places and names were drawn again with every small movement, about 25 times a second, on a map that stood still. Now only when something changed.
- A still map on a desktop screen, in the year 1100, zoom 16: about 4,450 calls to the canvas a drawing before and 1,080 after, 20 ms of script before and 5 ms after.
- While dragging there is no difference that can be measured without a graphics card (`speed.mjs`, about 400 ms a frame before and after): nearly all of that time is the land itself. Not tried on a real phone.
- Learned: do not write to a canvas that is drawn from in the same frame. A shared page for coloured icons made dragging slower, and small canvases did not.
- The owner made it a rule: rules 11 and 12 in `AGENTS.md`. `.githooks/pre-commit` bakes again when a commit changes a drawing, `npm install` switches it on, and `npm run check` looks too.
