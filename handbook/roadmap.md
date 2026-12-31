# Roadmap

Update this with every commit. The top of the list is what to do next. How the work is done is in [working.md](working.md), every wish of the owner in [requests.md](requests.md), what was built and when in [log.md](log.md).

## Where it stands (Dec 31)

Everything the owner asked for is built, apart from the open rows in [requests.md](requests.md), which have no end: stable over thousands of years, tuned without getting bland, and refining what exists. The owner's last word on direction: looks good, few new features, more playtesting, stability and better play, for as long as it takes.

- **Scores** for seeds 1 to 3 over 3,000 years average 91.2 of 100 (commit 34ca9cd). The storytellers score 89 to 94 and none runs away.
- **Known weak spots in the numbers** (eight worlds of 1,500 years, 94 points): realms live 89 years on average there, 102 over 3,000 years, and should live 120 or more, and one of some size is at war 54% of the time, a little too often. Seed 3 becomes industrial late, and its smoke still grows at the end of the run, which counts as running away.
- **Random presses** over Sandbox, Oracle, Among the gods and Pantheon, on a desktop and a phone, found no errors.

## Now, in this order

- [x] Do the storytellers feel different? They do since `diplomacy.temper`. `scripts/tellers.ts` compares them
- [x] The long quiet stretches. The longest fell from 381 to 116 years, with the law `records` and fairer weddings
- [x] Realms lived too short: every rising became a new country. Most are put down now (`src/sim/risings.ts`), and mean life went from 84 to about 98 years over 1,200 years (118 in worlds of 6,000 years, measured before this). The range still asks for 120. It comes from empires that made the history books, so it may be asking too much
- [x] Score made up worlds (generated, magic, fantasy): 90.2
- [ ] Runs of 6,000 years
- [x] Random presses in Lives, the worlds from books and the world builder found nothing wrong
- [ ] More short lists to replace: `grep -rn "pick(w, \[" src/sim` finds them. Next are games, magic lore, statutes and family lovers. Art and spies are done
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
