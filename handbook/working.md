# How this is worked on

For whoever carries on, a person or an agent. [vision.md](vision.md) says what the game is for. This page says how the work is done from day to day, and what the owner expects of whoever does it.

## Start here

1. Read `AGENTS.md`, [vision.md](vision.md), this page and [roadmap.md](roadmap.md). That is enough to begin.
2. Read the page for the part you touch: [simulation.md](simulation.md), [interface.md](interface.md), [modes.md](modes.md), [worlds.md](worlds.md).
3. Look a thing up in [decisions.md](decisions.md) before undoing it, and in [lessons.md](lessons.md) before debugging it.

The repo is the only memory. **Every wish of the owner becomes a row in [requests.md](requests.md), and every decision goes to [decisions.md](decisions.md) with its reason, in the same commit as the work.** A rule that holds from now on also goes on this page or into `AGENTS.md`. Nothing may live only in a chat.

## What the owner expects

- **Work on your own.** Do not stop to ask. Decide, write down why, and carry on. A step that cannot be undone and was not asked for is the exception. When the ask is done, stop and report: the owner does not want endless rounds of refining any more.
- **Commit and push often, build seldom.** Push every piece, so that nothing is lost when a machine goes down. But the owner looks at the site every few hours, so a build for every commit is a waste: about one in 30 minutes is right. `scripts/commit.sh` sees to that by itself. When the owner asks to see something, build at once (`live`). This replaced "every piece goes live as soon as it works" on Dec 31. Small steps by one agent go straight to `main`. A big change, or one made while somebody else is working, may go through a branch and a pull request, which the agent merges itself once the checks pass (the owner lifted the rule against them on Dec 31). Branches do not build the site.
- **Refine, do not pile up.** Since Dec 31 there are no new systems unless one matters a lot. The work is playtesting, better play, stability over thousands of years, and fewer contradictions.
- **Procedural all the way.** A list of five things to pick one from is a debt. Let it follow from the land, the people and what happened to them. Everything is a law with a switch and numbers, and one more metal, species or gang is one more row of data.
- **Realistic by default, playful in the game modes.** See [vision.md](vision.md).
- **Bake and keep, do not draw again.** The owner wants pictures baked into the repo wherever they can be, those that depend on the world made once and kept, and nothing on the map drawn again unless it changed. Rules 11 and 12 in `AGENTS.md`.
- **Judge by numbers, not by reading.** Long histories cost a lot to read. Score them, and read single lines only.
- **The numbers are not the goal.** See [scoring.md](scoring.md). A world that scores well and bores is a failure.
- **Be sparing.** Few helpers at once, and a cheaper model for simple jobs.
- **Old saves and links may break.** The owner said that they need not be kept working yet.
- **The simulation knows nothing of the screen.** `src/sim` imports nothing outside itself, so that it can be tested alone or be run elsewhere one day.
- **Privacy.** The repo is public. No personal details, no account ids, no private links the owner shared for reference, none of the worlds the owner sent as files. Other works are named only in the readme under "Inspired by", and in the three worlds from books.

## The loop

1. **Measure.** `npm run score -- 1-3 3000 earth --against <last result>` for the simulation, `scripts/monkey.mjs` and a look at its pictures for the screen, `scripts/pace.ts` for the Pantheon, `scripts/tellers.ts` for the storytellers, `scripts/stale.ts` for lines that are told too often.
2. **Pick the worst thing.** An impossible thing first, then something running away, then something dull, then something ugly.
3. **Find the wrong cause.** Most bad numbers came from a mistake in a law and not from its setting.
4. **Mend it**, and turn a short list into something that grows where you pass one.
5. **Look at samples.** A small script that prints twenty of the new lines finds more than a test.
6. **Check:** `npm run check`, `npm run lint`, and `npm test` once at the end. The suite takes five to nine minutes. On a failure run only that file again.
7. **Write it down:** a note in `handbook/inbox/<topic>.md`, then `python3 scripts/land.py "Row that is done"`. Update `GUIDE.md` when a player would notice, and [roadmap.md](roadmap.md) always.
8. **Commit and push** with `bash scripts/commit.sh "Title" "What and why"`. A title, an empty line, and what changed and why. The owner asked for the description by name: a title alone is not enough.
9. **See that it went live,** when the script says that the site is being built. Cloudflare Pages builds it from `main` by itself and reports on the commit (`gh api repos/{owner}/{repo}/commits/<commit>/check-runs`, or the green tick on GitHub). Then open the live site once. A build that fails leaves the old site up, so nobody notices by looking.

## Which script for what

Each script says on its first lines what it does and how to call it.

| Question | Script |
| --- | --- |
| Is history believable and stable? | `score.ts`, `stability.ts`, `extremes.ts`, `giants.ts`, `realm-ends.ts` |
| Did a law change what it should? | `ripple.ts`, `law.ts`, `laws-cost.ts` |
| What does one number in a law really change? | `sweep.ts` turns it over many worlds and marks only what luck does not explain |
| Which numbers for a law are best? | `tune.ts` tries many at once and checks the winner on worlds it has not seen |
| Do powers and modes play well? | `playtest.ts`, `pantheon.ts`, `pace.ts`, `duel.ts`, `powers.ts`, `trial.ts` |
| Does the text repeat? | `stale.ts`, `repeats.ts` |
| Does the screen hold? | `monkey.mjs`, `steps.mjs`, `controls.mjs`, `pages.mjs`, `title.mjs` |
| Do old worlds still play out the same? | `hash.ts` |
| New clips for the title page | `clips.mjs` records them, about ten minutes each. `backdrop.mjs` watches them fade into each other |
| What does the map ask of the canvas in a frame? | `draws.mjs`, `speed.mjs` |

## Traps

- **Four cores.** Scoring, tests and a browser at the same time make tests run into their time limit. Run them one after another, or give `--testTimeout=400000`.
- **Do not edit `src` while the tests run.** They load files late and will mix two versions. Score from a second git worktree, then you can go on working.
- **Compare like with like.** A run of 2,000 years scores differently from one of 3,000, and one seed moves by ten points through luck.
- **Start worlds through the title page** in a browser test. Worlds that skip it once hid a freeze from every script.
- **Look at the last picture** of a run that found nothing. The random presser found no errors in eight runs, and its pictures showed four things to mend.
- **The page keeps the chronicle, the worker does not.** An answer that needs events gets them sent along with the question.
- **Anything that raises a town's trade every year goes through `thrive`** in `realm.ts`, or it grows without end.
- **Anyone who can take a throne needs an ordinary death.** Use `mortal` from `nobles.ts`. A banker once bought a crown at 93.
- **After anything that takes land away,** think of who may have lost their last field: their wars, vassals and towns.
