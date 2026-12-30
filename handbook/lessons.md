# Lessons

Things that cost time. Symptom first.

## Drawing

- **Borders fat, dark and jagged while dragging on a phone.** The map lowered its resolution to keep up, and line widths were multiples of canvas pixels. Widths now use the screen pixel (`uLine`), the canvas never drops under one pixel per CSS pixel, and moving frames reuse baked land.
- **A texture cannot be read while it is drawn into.** Unbind the bake textures first, or the bake is silently black.
- **`preserveDrawingBuffer` is needed** for pictures and films.
- **Graphics can be lost** on phones when switching apps. The map rebuilds itself on `webglcontextrestored`.
- **Do not redraw when nothing changed.** `S.dirty` in MapView. A phone gets hot otherwise.

## Simulation

- **`>>` on a hash gives negative numbers,** then `undefined` from an array. Use `>>>`.
- **A realm dies and its land keeps its id.** Always go through `take` and `index`. Old bugs: occupied land no war explained, land left to dead realms.
- **The same sentence again and again.** `fresh` compared lines including "the" and names. It now strips them and remembers 320 lines.
- **Loops of tiny events.** Any chance that fires per cell per year will flood the chronicle. Give it a level of 1, or make its cause rare.
- **A power that seems to work may do nothing.** Several did nothing measurable until compared with worlds without them.
- **Leaders run away.** Whatever helps the strongest needs something that grows with size against it: reach, rot, leagues.
- **The fuzz tester reports a state whose capital is not its own.** Once it was a one-city state that lost two capitals in two years. Look before fixing.

## Tools

- **Chrome in a container has no graphics card.** Start it with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. Camera flights take several seconds, so wait before a screenshot.
- Browser scripts drive the game through `window.elsewhen`. `elsewhen.run(speed)`, `elsewhen.fly = {x, y, z}`, `elsewhen.f` is the current frame.
- Temporary TypeScript scripts must sit in `scripts/` for imports to resolve. Remove them after.
- Pages can take a minute or two. A push during a build cancels nothing, both run in order.

## A solid scrolling panel can hide the map
Chrome at phone width stops putting the WebGL canvas on the screen when a solid, scrolling panel covers part of it, though the canvas holds the right picture. A background a hair short of solid (`#eef3effc`) avoids it. Found in the world builder.

- **Class names are shared by every style sheet.** Three parts each called something `.life` and the page of a people folded over itself on a phone. Search `src/ui` for a class name before using it.

- **A line used in every raid of every century** is worse than no line. Count with `scripts/repeats.ts`. Lines built from parts (`woven`) help more than longer lists, and picking each part by turns makes the lists march in step, so pick among the rested half by chance.
- **Two files can want one name.** `src/sim/causes.ts` and a folder `causes/` are the same import. Look before naming a folder.
- **Tests that live whole worlds** need a file of their own, or they wait for each other and run into the time limit.
