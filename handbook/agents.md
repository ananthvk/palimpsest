# Using different agents on this repo

The owner may work with Claude Code, OpenCode, Codex or something else, one after the other or at the same time. This page says what each one gets by itself, what it has to do by hand, and how they stay out of each other's way.

## The rule

**`AGENTS.md` and this handbook hold everything that matters.** `CLAUDE.md` only points there. If you add a rule that all should follow, it does not go into a file that one tool reads.

| | Reads by itself | Skills | Hooks after an edit |
| --- | --- | --- | --- |
| Claude Code | `CLAUDE.md`, which includes `AGENTS.md` | `.claude/skills` | Yes, `.claude/settings.json` |
| OpenCode | `AGENTS.md` | finds `.claude/skills` too | No |
| Codex | `AGENTS.md`, up to 32 KB in all | does not look there, so open the files yourself | No |

Checked against the documentation of the tools on 31 December 2026. Keep `AGENTS.md` short, and let it point here.

## What Claude's files do, by hand

| File | Without Claude Code |
| --- | --- |
| `.claude/hooks/sim-maths.mjs` | `npm run lint` and `npm test` find the same maths that differs between browsers |
| `.claude/hooks/tidy.mjs` | `npx eslint --fix <file> && npx prettier --write <file>` after an edit. `npm run format` does all files, so do not run it while others have open work |
| `.claude/skills/add-mechanic/SKILL.md` | Read it before adding or changing a law |
| `.claude/skills/playtest/SKILL.md` | Read it before saying that something looks right |
| `.claude/skills/world-check/SKILL.md` | Read it before pushing a change in `src/sim` |
| `.claude/agents/chronicler.md` | Instructions for somebody who reads long histories and reports bad lines. Any agent can follow them |

They are plain text and hold no secrets of one tool.

**One hook works for every tool,** because git runs it: `.githooks/pre-commit` bakes the map icons again when a commit changes a drawing. `npm install` switches it on. If git does not run it, use `git config core.hooksPath .githooks`.

## The first ten minutes

1. `git pull`, then `npm install`.
2. Read `AGENTS.md`, [vision.md](vision.md), [working.md](working.md) and [roadmap.md](roadmap.md).
3. `npm run check && npm run lint`, to know that you start from something whole.
4. Take the top open item of the roadmap, or what the owner just asked.

The browser scripts drive a Chrome that is already on the computer. They look at `/usr/bin/google-chrome`. Set `CHROME=/path/to/chrome` if yours is somewhere else.

## Several at once

**One agent alone** works straight on `main`, pushes each finished piece with `scripts/commit.sh` (it keeps the number of builds down), and pulls before it starts.

**Two or more at the same time:**

- **Each has its own copy and its own branch:** `git worktree add ../elsewhen-<topic> -b <topic>`. Two agents in one folder overwrite each other's files and test each other's half finished work.
- **Each has its own area.** The simulation is the hard one: two people who tune laws at once cannot tell whose change moved the score. So one agent at a time in `src/sim`. Good second areas are the interface (`src/ui`), drawing (`src/render`), wording (`src/game`), playtesting and speed.
- **Say what you have taken.** Put your branch name behind the item in [roadmap.md](roadmap.md) and push that one line to `main` first. Take it out when you are done.
- **Small and often.** Bring `main` into your branch every hour or so, and finish pieces in a day. New things go in new files with one line in a list, see [helpers.md](helpers.md).
- **Notes go to `handbook/inbox/<topic>.md`,** not into `log.md`. Everybody writes at the top of the log, so it always collides. Whoever brings the branch to `main` runs `python3 scripts/land.py`, which files them.
- **Only one lands at a time.** Bring in `main`, run `check`, `lint`, `test` and `build`, then push. There is no staging, a push that is built is the live site. Never force a push to `main`.
- **When rows in a handbook table collide, keep both.**
- **One computer has only so many cores.** Scoring, tests and a browser at the same time make tests fail that are fine.

[helpers.md](helpers.md) is for helpers that one main agent starts and merges. They never push. This page is for agents that stand on their own.

## Handing over

Before you stop, also when a limit is near: push what works, push what does not work to a branch, and write in [roadmap.md](roadmap.md) what is done, what is half done and what comes next. The next one has only the repo.
