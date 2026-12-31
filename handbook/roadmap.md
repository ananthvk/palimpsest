# Roadmap

Update this with every commit. Nothing here is to be started unless the owner asks for it. How the work is done is in [working.md](working.md), every wish of the owner in [requests.md](requests.md), what was built and when in [log.md](log.md).

## Where it stands (Dec 31)

Everything the owner asked for is built. On 31 December the owner ended the endless refining: the game is at a reasonable level, so **do not go on by yourself**. Take the next wish, finish it, report and stop. What stands below without a tick is a list of ideas and not a list of duties.

- **Scores** for seeds 1 to 4 over 3,000 years average 94.7 of 100. The benchmark V1 (30 worlds of 1,500 years) stands at 96.8, see [bench/v1](../bench/v1/README.md).
- **Known weak spots in the numbers**: mankind grows a little too fast before steam (0.19% a year), and towns are still a little more alike in size than on the Earth (0.72, where the Earth has about 1). The largest realm ever holds about a third of the land in worlds of 3,000 years.
- **Random presses** over Sandbox, Oracle, Among the gods and Pantheon, on a desktop and a phone, found no errors.

## Done lately, and what could come next

- [x] Do the storytellers feel different? They do since `diplomacy.temper`. `scripts/tellers.ts` compares them
- [x] The long quiet stretches. The longest fell from 381 to 116 years, with the law `records` and fairer weddings
- [x] Realms lived too short: every rising became a new country. Most are put down now (`src/sim/risings.ts`), and mean life went from 84 to 105 years over 1,500 years and 129 over 3,000
- [x] Score made up worlds (generated, magic, fantasy): 90.2
- [x] Runs of 6,000 years: four of them are part of the deep level of the benchmark
- [x] Random presses in Lives, the worlds from books and the world builder found nothing wrong
- [x] The last short lists of magic lore, art, spirits, arks, party names, family quarrels and games now read the place they speak of (`src/sim/occasions.ts`). `grep -rn "pick(w, \[" src/sim` finds what is left, none of it seen often
- [x] Rivers: boats, ports, canals, eleven kinds of bridge, floods, new beds, and roads that are shut for some months (`src/sim/rivers/`)
- [ ] Speed over long games and on phones. No single law stands out, the cost is a long tail. Measure with `scripts/laws-cost.ts`

## Later

- Worlds from books: moves for a player who plays one person there
- Several players in one world. Every deed already names its god and its year
- Going from one world to another after death. An idea only

## Open question for the owner

- Rivals that learn from the player between games. Do not build it yet

## Known gaps

- Old links from before a simulation change lead to a different history
- Sound has been measured (quiet, never clips) but never checked by ear by its author
- Never tried on a real iPhone or a slow real phone by an agent. The way of drawing without WebGL 2 was made for the owner's phone and is not confirmed there
- The switches for icons and the pages of the single maps (Dec 31) were tried on a screen the size of a phone, not on a real one
- The year of one world runs on one core, see [decisions.md](decisions.md)
