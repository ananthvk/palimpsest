# Lessons

Things that cost time. Symptom first.

## Drawing

- **Borders fat, dark and jagged while dragging on a phone.** The map lowered its resolution to keep up, and line widths were multiples of canvas pixels. Widths now use the screen pixel (`uLine`), the canvas never drops under one pixel per CSS pixel, and moving frames reuse baked land.
- **A texture cannot be read while it is drawn into.** Unbind the bake textures first, or the bake is silently black.
- **`preserveDrawingBuffer` is needed** for pictures and films.
- **Graphics can be lost** on phones when switching apps. The map rebuilds itself on `webglcontextrestored`.
- **Do not redraw when nothing changed.** `dirty` in `ui/map/loop.ts`. A phone gets hot otherwise. Once a list of extra layers was never empty, and all towns and names were drawn 25 times a second on a map that stood still. `scripts/draws.mjs` shows such a thing at once.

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

## Patterns that came back

Taken from the "Learned" lines of [log.md](log.md), because each of them bit more than once.

- **A bad number is nearly always a mistake in a law,** not a wrong setting. Look for the cause before turning a dial.
- **A small fixed gift every year is never small** once ten systems give it. Take a share, not an amount. This is how giants became immortal.
- **A limit on the cheap way does more for variety** than any bonus on the others. It was so for waste, for energy and for miracles.
- **Gains without a price spread until everybody has all of them.** It was so for traits, magic, wings and wits.
- **A state with no way out swallows every story.** Give each one a way back.
- **The first version of a new law is far too loud.** 338 riots, forty tellings of one deed, a general strike every five years. Count before reading.
- **Jokes picked one by one do not add up to an idea.** Start from one cause and let the rest follow.
- **A line about a real cause beats ten lines to choose from.** The cause is never the same twice.
- **A count is a poor stand-in for a fact.** Ask what a people knows, not how much.
- **A search for the best player finds the worst rule.** Look at what the winners do. They had found one miracle to repeat.
- **Choose on one set of worlds, measure on another.**
- **Compare a dozen at once.** One people always looks fine. Twelve showed that all of them wore cotton.
- **Measure distance with `apart`.** On a round world, distance by hand is wrong.
- **A circle of imports can pass every test and still stop the built site.** Look at the build. Calls against the order of files go through `src/sim/hooks.ts`.
- **Ask `isReal(w)` or `livingPeoples`** before anything is made up about a people or asked of its language.
- **Code that reads the game's own sentences breaks without a sound.** Somebody rewords a line, and three proverbs and the heirs of swallowed realms are gone, with every test green. Share the words, see [words.md](words.md).
- **Another agent's report is a lead, not a finding.** Check each claim in the game first.
