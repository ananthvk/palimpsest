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
| `mysteries.ts` | A pack: Lord of the Mysteries |
| `paths.ts` | Its law: 22 paths of power, and what becomes of those who climb them |
| `omniscient.ts` | A pack: Omniscient Reader's Viewpoint |
| `stream.ts` | Its law: scenarios, constellations, incarnations, coins and probability |
| `gods.ts` | Seats the gods of a pack in the ordinary sky, with their churches |
| `before.ts` | Lets coins, law books and calendars grow for some years before the first day |
| `aid.ts` | The one place where such laws add strength to an army |
| `moves.ts`, `hand.ts` | What a player can do that only makes sense in that world. Each law offers its own moves, `makeMove` does one |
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

## Lord of the Mysteries

- Opens in 1349 of the Fifth Epoch with 11 realms on two continents. Knowledge begins with steam and stops there.
- The seven orthodox gods are gods of the ordinary sky. They live on belief, and one of them can be forgotten.
- **The paths.** There are 22, each with ten rungs. What makes people strong is a substance, and each path has a fixed amount of it. It is in people, in sealed artifacts, or free. A test adds it up. So the top is narrow without any rule that says so.
- Whoever climbs has to digest the last step first. Those whose group knows the acting method do it faster. Climbing early, or bad luck, ends with somebody losing control in a town.
- Churches hunt the others, and add strength to the army of the realm they live in. Secret societies do not.
- If the throne at the end of a path is empty, somebody can reach it and becomes a god like the others.
- The names of all 220 rungs were checked against two fan pages. How much each rung holds, and how likely it goes wrong, are our numbers.
- Which church has which path rests on fan pages, not on the book itself. The seats of Masin, Segar, East and West Balam could not be confirmed, so the towns there carry the names of their countries. Several towns stand where there was room.

## Omniscient Reader's Viewpoint

- Opens on the evening of the first scenario, on the real map of Korea, Japan and the coast around them. The coast was set down by longitude and latitude. Knowledge stops at the age of computers.
- Fourteen constellations are gods of the ordinary sky, spoken of by their titles. Gods of one nebula keep a pact as long as nothing breaks it.
- **Scenarios** fall on a town and the country around it, kill a share of the people there, and end. Each survivor has a story and some coins. The first one opens over Seoul with four people of the book in it. Nothing decides whether they live.
- **Constellations** pay coins to back a survivor, get a share of each story, and rise or sink in grade by how much story they have. Every open act costs probability. Whoever cannot pay is silent for 25 years.
- Somebody with four stories can become a constellation.
- The scenarios are our own, with our own names. The grade each constellation starts with is a guess.
- The realms are countries that exist. The game gives no rulers for them and says nothing about their people. Surya and the angels are prayed to by living people. Here they are the figures of the novel, and the game tells no tales about them.
- Titles and nebulas come from fan pages. The Korean nebula Hongik is left out, because nobody could confirm who is in it.
