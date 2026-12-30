@AGENTS.md

## For Claude Code

- Skills in `.claude/skills`: `playtest` (see the game in a real browser), `add-mechanic` (add something to the simulation without breaking replays), `world-check` (is history still dramatic and balanced).
- A hook in `.claude/settings.json` checks edited files in `src/sim` for maths that differs between browsers. Another formats and lints every edited file.
- The agent `chronicler` reads long generated histories and reports lines that repeat, contradict or read badly.
