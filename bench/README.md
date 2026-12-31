# The benchmark

`npm run score` is a workshop tool. Its worlds, its ranges and its sums change whenever somebody learns something, so its numbers from last week cannot always be held against those of today. A benchmark is the opposite: it never changes.

**[V1](v1/README.md)** is the first one. Read that page for all runs and all numbers.

## What is fixed

- The worlds of each level: seeds, kinds, sizes and years, in `v1/suite.json`.
- The judges: what is measured, which range is good, how a score is made. They are copies that live in `v1/`, apart from `scripts/score/`, so that nobody changes them by improving the workshop.
- Both together have a **seal**, a fingerprint in `suite.json`. When a letter of either changes, the benchmark refuses to run and a test fails.

## What each run keeps

Every number of every world, not only the score. Also the commit, a fingerprint of all of `src/sim`, the settings of each world, the version of Node, the seal, a fingerprint of each world in its last year, and which run it was held against. One file a run, in `v1/runs/`.

## How a change is judged

Each world is held against the same world in the **last good run**. A changed law also changes the luck of every world, so a difference counts only when it is larger than luck does to that many worlds (`compare.ts`).

| Verdict | Meaning | Good |
| --- | --- | --- |
| same | No difference beyond luck, or not a single world changed | yes |
| better | The score or some numbers rose, nothing fell | yes |
| mixed | The score rose, and some number got worse or the worlds got duller. Read the notes | yes |
| worse | The score fell, one world fell by more than 12 points, or numbers got worse and nothing made up for it | no |
| broken | A world stopped with an error, something cannot be true, or a number runs away | no |

On GitHub a finding is not a failure: the result is written down, shown as a warning on the run, and nobody gets a mail. A run turns red only when a world stops with an error or the benchmark itself does (`FOUND` in `run.ts`).

Later runs are held against the last good one, so a slow slide downhill is noticed too.

For the score, for the grade of every number and for every number about drama and diversity, a run keeps the mean and the median change, the standard deviation, a 95% confidence interval, the world that lost most, the one that gained most, and how many gained. All of it stands on the page of the suite and in the file of the run.

A world is the same each time it is run with the same laws, down to the last battle. So running one seed several times would tell nothing new, and luck is measured with more seeds instead.

### False alarms that V1 is known to raise

V1 is sealed, so these stay. Look whether it is one of them, and accept the run with that reason:

- A ruler over a hundred years old whom a god gave back up to forty years (`ruler.youth`).
- A town with more people than its province, when it is a flying city (`city.high`) that drifted over empty land.
- A number that runs away in a world that has just learned to feed ten times as many people. Bread, treasure and smoke grow with mankind and level off with it. `npm run score` takes that into account.

## Three levels

| Level | Worlds | Time on four cores | When |
| --- | --- | --- | --- |
| fast | 6 short ones | half a minute | On GitHub after each push that touched the game. Only looks for errors, contradictions and runaways. Keeps nothing |
| normal | 30 seeds of 1,500 years, held against themselves | about ten minutes | On GitHub after a push that changed `src/sim`. If several wait, only the newest runs |
| deep | 80 other seeds, four of them for 6,000 years | about an hour | On GitHub once a week, and whenever somebody asks for it |

Nothing of this is in the commit hook, so nobody waits for it. A simulation that was measured already is not measured twice. The deep level has seeds of its own: a law that was tuned until the thirty seeds liked it shows itself there.

## Running it by hand

```sh
npm run bench -- --level fast
npm run bench -- --why "what changed"
npm run bench -- --level deep
```

If the result is worse and that is fine, say why. The run then counts as good:

```sh
npm run bench -- --accept "why this is worth it"
```

**Do not chase the score.** A world can score well and be dull. That is why the numbers about drama are held against each other too, and why a change that makes worlds duller is never "better".

## A new suite

Never change V1. When something new should be measured, copy `v1` to `v2` without its runs, change it, close it with `npm run bench -- --suite v2 --seal`, run it once on the last commit that V1 knows, and say in the log why it was needed. If a change in `src/sim` renames something that a judge reads, mend the judge so that it measures the same thing, make sure that the numbers of the latest commit stay the same, and write the new seal by hand with a note here.
