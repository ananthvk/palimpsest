# Roadmap

Update this with every commit. The top of the list is what to do next. How the work is done is in [working.md](working.md), every wish of the owner in [requests.md](requests.md), what was built and when in [log.md](log.md).

## Where it stands (Dec 31)

Everything the owner asked for is built, apart from the open rows in [requests.md](requests.md), which have no end: stable over thousands of years, tuned without getting bland, and refining what exists. The owner's last word on direction: looks good, few new features, more playtesting, stability and better play, for as long as it takes.

- **Scores** for seeds 1 to 3 over 3,000 years are near 90 of 100 (commit 8190efc: 97, 92, 81). The storytellers score 89 to 94 and none runs away.
- **Known weak spots in the numbers:** too few towns lie at rivers or coasts (50%, should be 55 or more). The longest time without a great event is about 380 years. Seed 3 becomes industrial late, and its smoke still grows at the end of the run, which counts as running away.
- **Random presses** over Sandbox, Oracle, Among the gods and Pantheon, on a desktop and a phone, found no errors.

## Now, in this order

- [ ] Do the storytellers feel different? `scripts/tellers.ts` compares them. Each must do what its line on the title page promises
- [ ] The long quiet stretches. Find the years with `scripts/score.ts` and see what is missing in them
- [ ] Search for better numbers with `scripts/tune.ts` (realm.life, war.share, churn, grow.farm), with drama as a floor
- [ ] Score made up worlds (generated, magic, fantasy) and runs of 6,000 years
- [ ] Random presses in Lives, the worlds from books and the world builder
- [ ] More short lists to replace: `grep -rn "pick(w, \[" src/sim` finds them. Next are games, magic lore, statutes, spies, the art of a people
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
- The year of one world runs on one core, see [decisions.md](decisions.md)
