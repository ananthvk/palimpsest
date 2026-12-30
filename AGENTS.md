# Working on Elsewhen

Elsewhen is a browser god game about emergent history. The repo is called `palimpsest`. It is live at https://history.328080.xyz.

**Start with [handbook/README.md](handbook/README.md).** It says what the game is for, how it is built, why it is built that way, what went wrong before, and what comes next. Read `handbook/roadmap.md` to pick up the current work.

## Commands

```sh
npm install
npm run dev            # play locally
npm run check          # types
npm test               # laws hold, history replays exactly
npx vite build && npx vite preview --port 4173   # the build the browser scripts expect
npx tsx scripts/history.ts 42 2000               # read a history in the terminal
npx tsx scripts/fuzz.ts 100 2 1200               # random powers and laws, checks nothing breaks
```

Pushing to `main` deploys to the live site in about a minute. There is no staging, so run `check`, `test` and `build` first.

## Rules that are easy to break

1. **`src/sim` must be deterministic.** A world is replayed from its seed and the list of deeds, in any browser. Inside `src/sim` never use `Math.random`, `Math.sin`, `cos`, `exp`, `pow`, `log`, `hypot`, `**` (except `2 ** 31`), `Date`, or iteration order that depends on anything but the world. Use `dmath.ts` and `rng.ts`. A test enforces the maths part.
2. **All state lives on the world object `w`,** and must survive `freeze` and `thaw` in `snapshot.ts`. Rewinding, the Oracle's odds and share links depend on it.
3. **A change to the simulation changes every old link and save.** Do it when it is worth it, never by accident. New worlds options go behind a new field in `MapConfig` whose absence means the old behaviour.
4. **Nothing is scripted.** Do not make something happen at a date or to a chosen realm. Change a law, a cause or a chance, and let it follow.
5. **Say only what is true.** Every line of text the game shows about its world is read off the real state. No invented numbers or causes.
6. **No real peoples.** Names, faiths, arms and faces must not copy a real culture, religion or place.
7. **Write plainly.** Short sentences, sentence case, dry humour. No dashes as punctuation, no all-caps labels, no jargon.
8. Populations are in thousands.

## With every commit

- Write a title line, a blank line, then a description in plain words: what changed and why. A title alone is not enough. This holds for every agent and subagent.
- Add an entry to `handbook/log.md` saying what changed, why, and what was learned.
- Update `handbook/roadmap.md`, and any handbook page the change makes untrue.
- Never put personal details, account ids, tokens or private links in the repo. It is public.

## House style for code

TypeScript, no framework beyond React for panels, no runtime dependency without a good reason. The code is dense on purpose: long lines, short local names, one comment where the reason is not obvious. Match the file you are in.
