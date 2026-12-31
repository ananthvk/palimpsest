# Scoring worlds

Nobody can read four worlds of three thousand years after every change, so a script judges them.

This page is about the workshop tool, which may change. To know whether a change made the game better or worse, there is the [fixed benchmark](../bench/README.md), which may not.

```sh
npm run score -- 1-4 3000 earth                              # seeds 1 to 4, 3,000 years
npm run score -- 1-4 3000 earth --save /tmp/before.json      # keep the result
npm run score -- 1-4 3000 earth --against /tmp/before.json   # what got better or worse
npm run score -- 1-4 3000 earth violence.odds=0.8            # with a law set differently

```

## Every result is kept

Each run writes one file into `scores/` and one line into [scores/README.md](../scores/README.md): when, what had changed, which commit, which worlds, the score and the worst world. Commit them with the change. `sweep.ts`, `tune.ts`, `tellers.ts`, `stability.ts`, `worth.ts`, `pace.ts`, `laws-cost.ts` and `realm-ends.ts` keep what they print there too.

- Say what changed: `npm run score -- 1-8 1500 earth --why "Great plagues"`. Without it the title of the last commit is taken.
- Compare with an old run: `--against scores/2026-12-31-1035-37d1b75.json`.
- The column "Measured by" is a fingerprint of the ranges, the checks and the sum. When it differs, two scores cannot be compared. After a change to the measuring, measure the version before it once more, as in the run called "measured again the new way".
- It works from a second worktree too. The files land in the main copy.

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

## Luck is louder than you think

The same laws gave three worlds 91 points in one version and 84 in the next, where only the titles of paintings had changed: every roll of the dice after them fell differently. So never judge a law by three worlds. `scripts/sweep.ts` turns one number up and down over many worlds and puts a star only where the difference is larger than luck explains:

```sh
npx tsx scripts/sweep.ts regions.pull 0.7,1,1.4 1-8 1500
```

Use it to learn which number moves what, and `scripts/tune.ts` only after that, with six worlds or more.

## A score is not the game

A world can score well and be dull. When a number becomes the goal, it stops measuring what it was for. So the script also measures how a world would read (`scripts/score/drama.ts`): how many great events a century has, the longest quiet, how often the leading realm changes, how many great realms fall and come back, how many kinds of event there are, how many lines repeat, and how different the worlds are from each other. **These never count towards the score.** They are printed below it and carry a `!` when they are duller than in the world compared against.

- A change that lifts the score and lowers drama or variety is not an improvement. Undo it or balance it.
- Variety is measured between worlds, so it needs four seeds or more. One world that collapsed lifts it, so look at why it is high.

## Asking why realms end

`npx tsx scripts/realm-ends.ts 1 1500` lists how realms ended and how old they were. It showed that half of the conquered realms were younger than thirty years, which no single number had said.

## How much war

"At war or not" says little. One quarrel over a valley makes a whole year a year of war, and a large realm that sends riders to a far border is at war while nearly everybody in it ploughs. So `scripts/score/strife.ts` measures several things. The first readings, before and after wars learned to end (18 worlds of 1,200 years, `scores/`):

| | Before | After | Graded |
| --- | --- | --- | --- |
| Years with at least one war somewhere | 100% | 98% | no, a whole planet is hardly ever at peace |
| Years with a large war, one that kills a thousandth of mankind | 77% | 51% | no |
| Large wars in a century | 16 | 10 | no |
| Time a realm of some size is at war | 50% | 32% | yes |
| Time a realm has a war on its own land | 38% | 25% | no |
| People whose realm is at war, near or far | 47% | 35% | no |
| People who live where a war is fought | 6.2% | 4.4% | yes |
| Ruled land where a war is fought | 8% | 5.2% | no |
| Part of the dead that fell in the deadliest tenth of wars | 36% | 43% | yes, most wars should be small and a few terrible |
