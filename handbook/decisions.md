# Decisions

Each one says what else was possible, and why this was chosen. Look here before undoing something that seems odd. Add a new one in the same commit as the work, and say whether it was the owner's word or ours, when that matters.

## Simulation

- **Refining stops here (31 December).** The owner's word: stop at a reasonable level. Ours is what counts as one: the benchmark scores 96.8 with no world below 91, nothing impossible is left that it can find, 80 other worlds score 96.0, worlds of 3,000 years 94.7, and all tests pass. More rounds would mostly chase the score.
- **Cells, not agents.** People are densities on provinces. Agents would be livelier but far slower, and history at the scale of centuries needs thousands of years in minutes. The little walking figures on the map are only drawings.
- **Everything replays from seed and acts.** It gives share links, saves, rewinding and honest odds for free. The price is that a change to the laws changes old worlds, and that browser maths cannot be used.
- **Own maths functions.** Browsers may differ in the last bit of `Math.exp`, and one bit changes a history after a few centuries.
- **Knowledge lives on land, not in realms.** Conquering a place gets you its smiths. Losing it loses them. Dark ages came for free.
- **The Pantheon is part of the simulation,** not a layer on top, so that a game replays from its link.
- **Knowledge as bit masks.** Fast to compare and spread, with a ceiling of 64 techs.

- **The simulation knows nobody.** `src/sim` runs without a browser: no page, no drawing, no network. The owner asked for it so that it can be tested alone, or moved to a server one day. The linter and a second type check hold the line.
- **Every growth has a cost that grows faster.** See "Nothing should grow without a bound" in the log.

- **Many worlds at once, but one world on one core.** Whole futures are independent, so they are shared out among cores (`src/futures/`). One year of one world is not: about a hundred laws run in a fixed order, each reading what the one before it wrote, and none takes a tenth of the time (`scripts/laws-cost.ts`). Splitting it would mean shared memory, which needs special headers, and copying the world between cores several times a year, for a small gain. Making the laws cheaper gave more for less.

- **Giants are broken by causes, not by a limit on size.** Twice the owner saw one realm hold the whole map. A cap would have been one line. Instead distance, difference, taxes and the lack of a common enemy make regions leave ([log.md](log.md), "Nobody holds the whole world for ever"). A large empire now and then is fine, one that lasts for ever is not.
- **Empires are held back by what a court can mind, and huge cities by crowding.** Again no limit on size, only a cost that grows faster than the gain. The owner chose these two weak spots and the last short lists from our list, and left the speed of long games for later (31 December).
- **A river that moves lays the map again** (31 December, the owner's wish, the how is ours). The other choice was a flood that only spoils the soil. But borders, fields and roads follow the water, so the water itself has to move. The world keeps a list of moves, `courses`, and the map follows from the first one and that list, as it does with ground that a hand has moved. It costs about a tenth of a second each time, and happens a few times in a history.
- **Seasons are months lost, not weather.** A year is the smallest step of the world, so a road is not open or shut. It has a number of months without carts, and that costs trade, supplies and the choice of the way.
- **Bridges stand where goods cross, not where a map would look good with one.** They come from the trade that is there, so an empty country has fords.
- **Climate is worked out once, when a world is made.** Wind, rain shadow and currents decide it, and simulating weather each year would cost much for little. On the real Earth map 14 of 22 places that were checked get exactly their Köppen class, the others a neighbouring one (`scripts/climate.ts`). Magic may bend the climate later, and rain that is called is taken from a neighbour.
- **Coal and oil come from the deep past,** worked out once before year one, and not from dice. The owner's idea.
- **In made up worlds, buried things have the names people give them,** and show only once somebody has found them. "Uranium" beside a dragon broke the mood. The other choice was to leave them out, but the ground should hold what physics puts there.
- **Mana, not atoms, carries a magic world.** One world ran 95% on atoms. No source may take over everywhere, and a recovery after a fall takes another road, because the easy coal is gone.
- **The world is round, the map is flat.** East and west are joined for everything, through `apart` in `around.ts`. Only the shape setting can give a world a true edge.
- **What moves on the roads follows from what a people really knows,** never from a count of crafts. Counting gave wizards lorries.
- **Shared words in one place, a law's own words beside the law.** The owner suggested one directory for all strings, so that a change is made once, and left the how to us. Of about 12,600 texts some 350 stood in more than one place. Those moved to `src/words` and `src/sim/words`, and a test keeps it so. The rest stay with the law that says them, because one has to see there what is true when it is said. See [words.md](words.md).
- **Tellers only turn the laws.** A storyteller makes things likelier or rarer and never makes one happen. "Nobody" is the default and leaves the laws as they stand. Names are our own.

## Faiths, gods, magic and souls

- **Worship is power,** one law for all. A hero, a king, a beast, a tree or a machine can climb by it, and falls when the prayers stop. The other choice was a fixed heaven, which is what the older Pantheon still has.
- **Ideas give birth to gods, things do not wake up.** Who prays to the sun gets a god of the sun, with authority over light, paid from its worship. The sun itself is never touched. The owner was unsure here, this reading was ours.
- **A god that holds too much splits.** The owner's idea, so that nobody runs away with the game. Signs come first, some divinity is lost into the world, and the player is bound by it too.
- **Letting it out must not be a loop.** An unstable god can shed divinity through calamities. The owner feared that a huge god would do so for ever. So strain comes back faster with size, and each calamity costs more faith than the one before.
- **What beats what follows from qualities.** Each authority has a few (hot or cold, still or moving) and the table is computed from them. So worlds from nothing get a table that makes sense, and one table decides both fights and which authorities can live in one god.
- **Origins of gods are balanced by counting.** Nearly half had been plants. What is prayed to already makes room for something else.
- **Souls are not spirits.** Souls are a ledger that balances, spirits are something that happened to somebody. Neither exists in Earth worlds. Rebirth and going back in time are off unless switched on. Moving to another world after death is an idea only.
- **Faiths are built from kinds of teachings,** what is asked about food, fasts, burial, pictures, war and money. A mixture never carries the name of a real religion. Real faiths appear only in "Our own past", described and not judged.
- **Magic has two pages,** what its people believe and what is true. The gap between them is where the stories are.
- **Real peoples are left alone.** In "Our own past" they all have the same numbers, and laws that would make things up about them do not run (`MADE_UP` in `step.ts`, `livingPeoples` in `src/game/living.ts`).
- **Worlds from books are packs of data** that can be taken out one by one, should a rights holder object. Names are facts and are used. Published maps and texts are other people's work and are not copied, although the owner asked for exact maps.

## Judging and tuning

- **A score from plain numbers, no machine learning.** The owner offered both. Ranges from real history can be read and argued with, a trained judge cannot. Many random worlds and a simple search (`scripts/tune.ts`) do the rest.
- **Realism is a fence, not a goal.** The owner warned of Goodhart's law. Drama and variety are measured beside the score and never added to it, tuning is checked on seeds it has not seen, and somebody still reads samples. See [scoring.md](scoring.md).
- **Made up worlds are not held to the pace of the Earth,** only to the shape of history.
- **From an outside review** (December 30) these were taken up: tests over many seeds, "Why it happened", two peoples side by side, layers under a town, lives tied to large events, speed measured over long games. Reviews by others are advice and not orders, and the owner says so each time.

## Game

- **Honest odds and honest consequences.** The Oracle runs the future. "What did my miracle change" compares worlds with and without it. Players notice when a game flatters them.
- **Prayers and plots** exist because the middle of the Pantheon was empty: power filled up and there was no obvious thing to do. A real problem somewhere on the map is the best prompt.
- **No tutorial.** Hints appear once, where they apply.

- **A bend belongs to its mode.** Only `src/sim/bends.ts` may make a game kinder or faster than life, so that the stories of the default stay honest. See [vision.md](vision.md).
- **The laws are open in the Sandbox and shut in the games** until the player allows cheats, and then the world is marked.
- **A click never zooms out.** It goes near enough to see the thing, or only centres it.

## Drawing

- **Raw WebGL, no three.js.** Suggested by the owner and measured. The map is one triangle with one shader, so there are no meshes, cameras or materials for three.js to manage. Our whole page is about 145 kB compressed, so three.js would roughly double the download, and the same shader would run at the same speed. It would earn its place if the game gained true 3D scenes.
- **No Rust or WASM for now.** Measured with `scripts/profile.ts`: a year of a medium world takes 3 to 5 ms, in its own thread, so it never holds up the picture. The time is spread over some twenty functions with none above 13%, so there is no hot loop to move out. A rewrite of 200 kB of rules would buy perhaps twice the speed on the fastest setting only, and would cost a second language, a build chain and shared-memory copies. Reconsider if a world grows past about 60,000 provinces, or if the Oracle's futures need ten times more runs.
- **Where the time really goes** (`scripts/speed.mjs`, phone size, processor slowed four times): almost all of it is filling pixels, under 15% is our script. So the work goes into drawing fewer pixels less often: baked land while moving, cached figures, close-up scenery drawn with a margin and then slid, text widths remembered.
- **A second way to draw without WebGL 2.** The owner's phone refused it although the phone has it, probably after a crash of the graphics. Not confirmed on that phone yet.
- **Clips behind the title page.** A live world made it lag. `scripts/clips.mjs` records them from the game. Phones get smaller, upright ones. The price is about 50 MB in the repo, so replace clips rather than adding more. They show early ages and wild land, not late ages, because the owner found all the signs too crowded. The world changes slowly in them, and everything fades (Dec 31).
- **Icons are drawn in code and baked into one picture** (Dec 31, the owner's wish). They used to be drawn by the game itself, which took thousands of strokes a frame. The code stays the source, so they are easy to change, and can still take a realm's colours. The price is a picture of 370 kB, fetched once.
- **A git hook bakes the icons, not a hook of one agent** (Dec 31). Several tools work on this repo, and git is what they share. It needs no package. A hook can be skipped, so `npm run check` and a test look as well.
- **Which icons a map shows is a table, and the player's choice is kept for each map** (Dec 31, the owner's wish). One setting for all maps would mean switching carts off for trade and on again for the world. Names of towns are not icons: they stay when all icons are hidden. On the map of everything a press still means the town, because the whole province belongs to it there.
- **Coloured icons have a small canvas each.** One large page for all of them was tried and was slower while the map moves, because a canvas that is drawn from and then written to is copied whole.
- **Arms are inherited.** A realm that breaks away keeps its parent's sign on a new field, so families of realms can be seen.

- **Bred weights, not a neural network.** The rivals already list sensible moves, with the reasons on the map. What they lacked was judgement about which one now. 67 numbers can hold that, ship as text, run in no time and give the same answer in every browser. Training is offline (`scripts/breed.ts`). For now rivals do not learn from the player. A game must replay exactly from its link, so learning could only happen between games, with the learned numbers stored in the save. Whether to build that is still the owner's choice.

## Project

- **A static site on Cloudflare Pages,** linked to the GitHub repo, so that a push is a deploy. The owner wanted no server. Everything a player keeps stays in their browser.
- **Worlds are kept in IndexedDB, not in local storage** (`src/shelf.ts`). The owner said local storage, which holds about 5 MB, too little for one world. Settings and small choices do use local storage.
- **TypeScript, React for the panels, nothing else at run time.** React because the panels are many and change often. The map and the simulation use no library.
- **Prettier and ESLint decide the layout.** The owner could not read the first, condensed code. Readability counts as a feature.
- **One build in 30 minutes at most** (Dec 31). The owner looks every few hours and found a build for each commit wasteful, but wants commits pushed often in case a machine is lost. A note in the commit message skips the build. A separate branch for the live site would have done it too, but needs a change of the settings at Cloudflare, and each agent would have to remember two branches.
- **Straight to `main`.** One author at a time, deploys take a minute, and the tests are quick.
- **Public repo named `palimpsest`, game named Elsewhen.** The first name was thought too obscure.
- **How far a plague gets is luck and geography, not a setting.** Outbreaks differ a hundredfold on Earth. So most here come to nothing and a few change everything, which reads better than a steady number of middling ones.
- **The scripts keep the scores, not the agent.** The owner wants a history of every evaluation. A rule that depends on somebody remembering is forgotten, so `score.ts` and the other measuring scripts write into `scores/` each time. A fingerprint of the way of measuring stands beside each score, so that a fairer ruler is not mistaken for a better world.
- **Most risings fail.** A rising used to become a country every time, which filled the map with realms that lasted ten years. On Earth most revolts were put down. A failed one still leaves a mark: fewer people, a scar on the town and a grievance with a date.
- **The benchmark is a copy.** `bench/v1/` holds its own judges, copied from `scripts/score/`, and a seal over them. Sharing the code would let anybody move the ruler while improving the workshop. The price is code that stands twice, on purpose.
- **More seeds, not more runs of one seed.** A world is the same each time, so repeating it says nothing about luck. The same seed before and after a change is a pair, and thirty pairs show a change of about one point.
- **The deep level has other seeds than the normal one.** Laws get tuned until the normal seeds like them. Seeds that nobody looks at show whether that was real.
- **War is measured in several ways.** By years nearly every world is always at war somewhere, which says nothing. The part of people who live where it is fought, and how unequal wars are, are graded. The others are only shown.
- **Most wars end because somebody has what they wanted.** Before, a war ended only from exhaustion, so nearly all were long and alike. Wars of faith and of independence still go on, so a few are very long.
- **Fashion is a law, the ages are not a list** (Dec 31). Architecture could have gone through a fixed row of periods for everybody. Instead each style swings between plain and ornate by its own history, and new tools only make a change likelier, so every people has periods of its own.
- **Tall buildings follow the old style of their people.** Real towns of glass look alike the world over. The owner wants to see who built a town, so realism gives way a little here.
