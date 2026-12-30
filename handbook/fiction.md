# Worlds of fiction

A section on the title page holds worlds from books, with the real names and terms of those books. The owner asked for them. They are the second exception to the rule that nothing here copies a real name, after "Our own past".

## What may be in one

- Names and terms, as facts. They are looked up, not remembered, and what could not be confirmed is left out.
- Sentences written for this game. No quotations, no close retelling of the plot, no pictures.
- Land worked out from what is written about it: this range is north of that river. Nobody traces, copies or downloads a published map, because those are other people's drawings. So the map is recognisable, but it is ours and not a replica.
- The note that the world is unofficial. It stands on the title page and on the page "About this world". It comes from `UNOFFICIAL` in `src/sim/fiction/index.ts`.

## How a pack works

`cfg.fiction` holds the key of a pack. Without it nothing in this folder runs, and old worlds stay as they were.

| File in `src/sim/fiction/` | What it does |
| --- | --- |
| `pack.ts` | The shape of a pack. Read this first |
| `index.ts` | The list of packs. One line each |
| `middle-earth.ts` | A pack: data and nothing else |
| `land.ts` | Turns the plan of the land into heights, weather, rivers and goods at any map size |
| `settle.ts` | Lays out the first day: peoples, realms, towns, bonds. Also names new towns, realms and peoples later on |
| `shadow.ts` | Laws of Middle-earth: the dark power, the rings, and the elves who leave |
| `aid.ts` | The one place where such laws add strength to an army |
| `page.ts` | The shape in which every law reports to the page "About this world" |

After the first day nothing is scripted. A pack only says how things stand. The ring may be found, unmade or lost for good, and it is different with every seed.

To take a world out, delete its file and its line in `index.ts`, then its laws in `rules/list.ts` and `step.ts`.

## Adding one

1. Write the plan of the land as outlines, ridges and rivers on a grid of your own. `line()` reads them from text, so they can be corrected by hand.
2. Add peoples, realms, towns, and names for lands that nobody holds yet.
3. If the world has a law of its own, put it in its own file, keep its state in `w.fiction`, and give it an entry in `rules/list.ts` with `needs` set to the key.
4. Run `npx tsx scripts/fiction.ts <key> 300`. It prints the history, marks broken sentences and checks the replay.
5. Run `FICTION=<key> npx tsx scripts/fuzz.ts 1 1 300`. `tests/fiction.test.ts` picks the new pack up by itself.

## Middle-earth

- Opens in 3018 of the Third Age with 23 realms. Knowledge stops at the Middle Ages.
- **The shadow** grows while Mordor stands, faster with more land, and slower when it is at war. It lends strength to armies that serve it and draws in realms that lean its way. It may find the One Ring. Somebody else may unmake the ring first.
- **The elves are leaving** a few at a time, and quickly once their rings have lost their power.
- Mithril is in one place, and the realm that has it is Moria.
- Numbers of people are a guess of ours. The books give none.
- First names that rulers get after the first day are made in the manner of each people. They are not from the books.
