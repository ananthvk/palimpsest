# Working on Elsewhen

Elsewhen is a browser god game about emergent history. The repo is called `palimpsest`. It is live at https://history.328080.xyz.

**Start with [handbook/README.md](handbook/README.md).** It says what the game is for, how it is built, why it is built that way, what went wrong before, and what comes next. Then read [handbook/working.md](handbook/working.md) for how the work is done and what the owner expects, and [handbook/roadmap.md](handbook/roadmap.md) for what is done and what is left. **Work only on what the owner asks for, then stop and report.** The endless refining of December 2026 is over.

Any agent can work here: Claude Code, OpenCode, Codex or another. The files under `.claude/skills` are plain instructions worth reading whatever tool you are. If you are not Claude Code, or if somebody else is working on the repo at the same time, read [handbook/agents.md](handbook/agents.md).

## Commands

```sh
npm install
npm run dev            # play locally
npm run check          # types
npm run lint           # mistakes and banned maths
npm run format         # Prettier and ESLint fixes
npx tsx scripts/hash.ts 500 3   # fingerprints of worlds, to prove old ones did not change
npm test               # laws hold, history replays exactly
npx vite build && npx vite preview --port 4173   # the build the browser scripts expect
npx tsx scripts/history.ts 42 2000               # read a history in the terminal
npx tsx scripts/fuzz.ts 100 2 1200               # random powers and laws, checks nothing breaks
npm run score -- 1-8 1500 earth --why "what changed"   # judges worlds by numbers and keeps the result in scores/
npm run bench -- --level fast                    # the fixed benchmark, see bench/README.md. Never change a sealed suite
npx tsx scripts/stability.ts 1 2 1200              # many worlds side by side, reports what is out of range
node scripts/monkey.mjs http://localhost:4173/ Sandbox phone 70 3   # presses things at random, reports errors
npx tsx scripts/laws-page.ts                    # writes handbook/laws.md after a law changed
npm run icons                                   # bakes the map icons after a drawing in src/render/icons changed
npx tsx scripts/climate.ts                      # does the climate of the Earth map agree with the Earth
```

**Commit and push often.** Use `bash scripts/commit.sh "Title" "What and why"`. It pushes to `main` every time, so that nothing is lost with a machine.

**A push does not deploy.** Automatic builds at Cloudflare are switched off, so the live site stays as it is until somebody deploys by hand. Never tell the owner that something is live because it was pushed. Deploy only when the owner asks: be on an up to date `main`, run `check`, `lint` and `test`, then `npm run deploy`. It builds on this machine and uploads `dist`, and needs Wrangler logged in to the owner's Cloudflare account. If it is not, say so and leave it to the owner. There is no staging.

## Rules that are easy to break

1. **`src/sim` must be deterministic.** A world is replayed from its seed and the list of deeds, in any browser. Inside `src/sim` never use `Math.random`, `Math.sin`, `cos`, `exp`, `pow`, `log`, `hypot`, `**` (except `2 ** 31`), `Date`, or iteration order that depends on anything but the world. Use `dmath.ts` and `rng.ts`. A test enforces the maths part.
2. **All state lives on the world object `w`,** and must survive `freeze` and `thaw` in `snapshot.ts`. Rewinding, the Oracle's odds and share links depend on it.
3. **A change to the simulation changes every old link and save.** Do it when it is worth it, never by accident. New worlds options go behind a new field in `MapConfig` whose absence means the old behaviour.
4. **Nothing is scripted.** Do not make something happen at a date or to a chosen realm. Change a law, a cause or a chance, and let it follow.
5. **Nothing is hard-coded where it could grow.** Names, myths, scripts, coins, laws and customs come from the land, the people and what happened to them. Everything about a world can be set in the world builder.
6. **Say only what is true.** Every line of text the game shows about its world is read off the real state. No invented numbers or causes.
7. **No real peoples.** Names, faiths, arms and faces must not copy a real culture, religion or place. There are two exceptions. One is the section "Fiction" (`src/sim/fiction/`), three worlds from books that the owner asked for by name, see [handbook/fiction.md](handbook/fiction.md). No other work may be named in the code, the site or the handbook. The section "Inspired by" in `README.md` is the one place that credits other works, also at the owner's wish. The other is the mode "Our own past" (`src/sim/real/`), which the owner asked for too. There, real names are used and nothing may be made up about a living faith or a people: no tales, no traits, no jokes, and the same numbers for all.
8. **Write plainly.** Short sentences, sentence case, dry humour. No dashes as punctuation, no all-caps labels, no jargon.
9. Populations are in thousands.
10. **Every sentence stands in one place.** Buttons, headings and shared phrases are in `src/words` and `src/sim/words`, names of laws and techs in their tables. Never compare with a sentence written out by hand. See [handbook/words.md](handbook/words.md).
11. **Bake pictures, do not draw them as the game runs.** An icon that looks the same in every world goes into `src/render/icons/drawings` and is baked with `npm run icons`. One that depends on the world is drawn once and kept. **After every change to a drawing the icons must be baked again** and committed with it. A commit hook does it, `npm run check` and a test fail without it. See [handbook/interface.md](handbook/interface.md).
12. **Draw again only what changed.** Towns, places and names stay as they are until the world, the view or a setting changes. Never redraw them because something else moves. Count with `node scripts/draws.mjs` before and after a change to the map.

## With every commit

- **The repo is the only memory.** Every wish of the owner goes to `handbook/requests.md` and every decision, with its reason, to `handbook/decisions.md`, as it happens. Nothing may live only in a chat.
- **Every score and measurement stays in the repo**, with what had changed. The scripts write it into [scores/](scores/README.md) by themselves: say what changed with `--why "…"` and commit the files. A number that is only in a chat does not count.
- **After a change to `src/sim`, look at [bench/v1](bench/v1/README.md).** GitHub measures it by itself. If the verdict is worse, mend it or accept it with a reason.
- Commit the scripts you test and measure with to `scripts/`, with a line on top saying what they do and how to call them. The next agent needs them too.
- Write a title line, a blank line, then a description in plain words: what changed and why. A title alone is not enough. This holds for every agent and subagent.
- Add an entry to `handbook/log.md` saying what changed, why, and what was learned.
- Update `handbook/roadmap.md`, and any handbook page the change makes untrue.
- Never put personal details, account ids, tokens or private links in the repo. It is public.

## House style for code

- TypeScript, no framework beyond React for panels, no runtime dependency without a good reason.
- **Write for a reader who has never seen the file.** Names say what a thing is. One statement a line. Short functions that do one job. A comment where the reason is not obvious, and a line above each exported function saying what it is for. Old code still has one-letter names: rename them when you work there.
- **Keep it modular.** A new system is a new file plus one line in a list (see [handbook/helpers.md](handbook/helpers.md)). Data that describes the world (names, kinds, chances) belongs in tables or generators, not inside logic.
- Prettier and ESLint decide the layout. `npm run format` fixes everything, `npm run lint` checks it, and a hook runs both on each file Claude Code edits.
