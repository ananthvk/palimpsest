# Scoring worlds

Nobody can read four worlds of three thousand years after every change, so a script judges them.

```sh
npm run score -- 1-4 3000 earth                              # seeds 1 to 4, 3,000 years
npm run score -- 1-4 3000 earth --save /tmp/before.json      # keep the result
npm run score -- 1-4 3000 earth --against /tmp/before.json   # what got better or worse
npm run score -- 1-4 3000 earth violence.odds=0.8            # with a law set differently

```

## What it looks at

1. **Numbers against the Earth** (`scripts/score/metrics.ts`). How long realms, reigns, houses and wars last, how large the largest realm gets, how town sizes fall off with rank, how many die in wars, how fast mankind grows, how far apart the great inventions come. Each has a good range and a wider one, with a note on where it comes from. Inside the good range is a 1, outside of the wide one a 0.
2. **Things that cannot be** (`scripts/score/nonsense.ts`). Living realms without land, towns with more people than their province, wars with one side dead, crafts without what they are built on, dead realms that act in the chronicle. Each kind costs 4 points.
3. **Numbers that run away.** Every amount in the whole world is followed by the place where it is kept. One that keeps multiplying costs 4 points too.

`scripts/score/ledger.ts` writes down what the numbers need, every ten years.

## How to read it

- A line with `!` is where the work is. A score alone says little, the lines say what to do.
- Four worlds are the least. Chance moves a single world by about ten points.
- Look for a wrong cause before turning a dial. Most bad numbers so far came from a mistake in a law and not from its setting.
- Made up worlds are held to the same shape of history, not to the pace of invention. Lines marked `earthly` are left out there.
- To add a line, add a row to `METRICS` or a function to `CHECKS`. The ranges are wide on purpose: a world may differ from the Earth, but its laws should not lead where no history has been.
