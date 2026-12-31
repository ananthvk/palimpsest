# Roadmap

Update this with every commit. Top of the list is what to do next. Everything the owner asked for is in [requests.md](requests.md), item by item, with its state. What was built and when is in [log.md](log.md).

## Now

- [ ] Speed over long games, on phones too. No single law stands out any more, the cost is a long tail. Measure with `scripts/laws-cost.ts`
- [ ] Easy to read: the pages of realms and towns are very long on a phone
- [ ] Late centuries: read years 1500 to 2500 now and then. What is told too often there goes down by itself (`heed` in `src/sim/core.ts`), but new laws need several wordings from the start
- [ ] Playtests of long worlds and of the worlds from books, then fix what reads badly

## Later

- Worlds from books: moves for a player who plays one person there
- Balance both game modes again. They were last measured before many laws came in
- Several players in one world. Every deed already names its god and its year
- Going from one world to another after death. An idea only

## Open question for the owner

- Rivals that learn from the player between games. Do not build it yet

## Known gaps

- Old links from before a simulation change lead to a different history
- Sound has been measured (quiet, never clips) but never checked by ear by its author
- Never tried on a real iPhone or a slow real phone by an agent
- The year of one world runs on one core, see [decisions.md](decisions.md)
