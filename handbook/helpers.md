# Working side by side

Several agents often build at once, each in its own git worktree and branch. These rules keep the merges easy.

**Set up.** `ln -s <main checkout>/node_modules node_modules` in your worktree. Read `AGENTS.md`, then the handbook pages for the part you touch, then the code.

**Put new things in new files.** The shared files have places made for one more line:

| You are adding | New file | One line in |
| --- | --- | --- |
| A yearly rule of the world | `src/sim/yours.ts` | `src/sim/step.ts` |
| State it keeps | an optional field on its own line | `World` in `src/sim/types.ts` (freeze and thaw copy everything) |
| A question panels can ask | `src/game/yours.ts` | `src/game/answers.ts` |
| A section on a realm, people, faith, city or land page | `src/ui/Yours.tsx`, using `useAnswer` | `SECTIONS` in `src/ui/extra.tsx` |
| A tab in the encyclopedia | the same | `TABS` in `src/ui/extra.tsx` |
| Something drawn on the map | `src/render/yours.ts` | `UNDER` or `OVER` in `src/ui/layers.ts` |
| Something on the map that can be pressed | push to `things` while drawing | |
| A kind of icon on the map | ask `shows('yours')` before drawing | `SIGNS` in `src/ui/map/signs.ts`, with the maps that show it |
| What a press tells on a map of one thing | a part in `src/ui/Here.tsx` | `HERE` in `src/ui/map/here.ts` |
| An effect that can be switched off | `if (on('yours'))` | `SWITCHES` in `src/ui/settings.ts`, with a `group` for its heading in the panel |
| A remembered choice | `remember` and `recall` | |
| Styles | `src/ui/css/yours.css`, imported by your component | |

Change shared files in as few lines as you can. Run `npm run format` before each commit, on your own files.

**Do not edit** `handbook/log.md`, `roadmap.md` or `requests.md`. Write your entry to `handbook/inbox/<branch topic>.md` instead: what changed, why, what was learned, what is left. Whoever merges files it. Do update the other handbook pages your work makes untrue.

**Commit on your own branch, often. Never push, never touch `main`.** Each commit has a title, a blank line and a plain description of what changed and why, then the trailers you were given.

**Share the computer.** Four cores. Run anything heavy (the whole test suite, a browser, a run of more than 20 seconds) in a shared slot, for example `flock /tmp/heavy.lock <command>`. Serve your own build on your own port. Close your browsers and stop your servers.

**Before you say it is done:** types, lint, tests, and a look at real screenshots at 1280x800 and 390x844. For a simulation change also `scripts/fuzz.ts` and `scripts/shape.ts` against main, and read a chronicle.
