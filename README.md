# Elsewhen

A god game about emergent history, running entirely in the browser. Play it at **https://history.328080.xyz**.

Nothing in the world is scripted. Terrain, climate, peoples, languages, faiths, rulers, wars and names all come out of a seed and a set of small laws that act province by province, year by year. Empires are not placed. They happen, and then they stop happening.

![The realms of a thousand-year-old world, with the timeline of who ruled what below](docs/realms.jpg)

## Ways to play

- **Pantheon.** Four gods, one world. Choose a people, live on their worship, and win three in five souls before three rival gods do. The rivals spend the same power on the same miracles. Your worshippers pray about what is really happening to them, and answering pays. Rivals hatch plots, each according to its nature, and your priests see them coming in time to spoil them. They offer pacts, demand tribute, and remember betrayals. When any god nears half of all souls, the others swear a league of heaven against it and strike at its greatest realm. If that god is you, your people see the strike coming and you can still turn it aside.
- **Sandbox.** Watch, or use any of 30 powers at no cost. Turn the world's own laws up or down while it runs: hunger for war, fervour, drift of speech, curiosity, loyalty, calamity, bounty. Drag the timeline to look at the past, and scroll over it to zoom in. Rewind to any year, change something or roll new luck, and compare the new history with the one you undid.
- **The Oracle.** You speak prophecies about a world that does not know you exist, then spend limited influence making them come true. The odds are real: before each chapter the game plays the future forward many times and counts what happens. Unlikely prophecies pay more.
- **Today's challenge.** One world and one goal a day, the same for everyone: raise the smallest realm, bring down the greatest, grow a great city. Every power is free, and the fewest miracles wins.

History does not stop at the modern age. Realms found councils to keep the peace, great powers can end the world in an afternoon and leave the survivors to relearn it, and some people build arks and go.

![The same world at night in the electric age](docs/night.jpg)

Ten map layers show realms, cultures, languages, faiths, knowledge, people, unrest, trade, bare land, and the world at night, lit first by hearths and later by electric cities.

![Six cities as a traveller would see them: a pagoda town, a siege, desert huts, a domed harbour, a golden age, and electric towers](docs/cities.jpg)

Every city has a view drawn from its real state: its landscape, size and tools, the roofs its people build, its wonders, and whatever is happening to it today.

Realms carry arms, and a realm that breaks away keeps its parent's sign on a changed field. Rulers have faces, and a family's nose and hair run through its whole house.

Every people has its own language with its own word order, related to its cousins by regular sound shifts. Touch one to read its proverbs, which only ever come from things that happened to it, and a song in its own tongue about someone or somewhere it lost. Every faith has its own story of the beginning, drawn from the land its founders knew, and holy days that mark real events.

In any mode you can follow one realm, people or faith. You hear all its news, and when it ends, time stops for its epitaph and you choose whose story comes next.

In the Sandbox, every deed is put to the test. When you use a power, the game quietly runs eight worlds in which you held back and eight more in which you did it again. A generation later the chronicle tells you what the deed really changed, and says so when it was only luck. You can also ask what a realm's chances are: the game looks at eight of its possible futures.

A world is its seed plus what you did to it, so a whole history fits in a link. You can also save a picture, a time-lapse film, or the whole history as an illustrated book.

## The laws

| Law | What it does |
| --- | --- |
| Food | Soil, climate and know-how set how many people a province can feed. People move toward room. |
| Knowledge | Lives on the land, spreads by contact, starts where many minds meet, and is forgotten when a place empties. |
| Speech | Drifts everywhere, evened out by talk. Isolation makes daughter languages with regular sound changes. Long mixing makes hybrids. |
| Belief | Passes between neighbours. Prophets need crowds, letters and trouble. Faiths split along political borders. |
| Solidarity | Grows on hostile frontiers and decays in comfortable heartlands, after Ibn Khaldun and Peter Turchin. |
| Reach | A state's orders fade with travel time from its capital. Roads, writing and rail stretch it. |
| Decay | Success swells the court. Corruption grows with size and age until someone reforms it or it breaks. |
| Grudges | Every war leaves a memory that makes the next one likelier. Conquered lands remember who they were. |
| Marvels | Quiet, well-run realms can enter a golden age. Great cities raise great minds. Captains plant colonies. Unhappy minorities sometimes leave. |
| Wonders | Temples spread faith, libraries ideas, gardens calm, harbours trade. Conquerors rededicate or burn them, and time takes the rest. |

## Running it

```sh
npm install
npm run dev        # play locally
npm test           # laws hold, history replays exactly
npx tsx scripts/pantheon.ts smart 1,2,3   # and the Pantheon
npx tsx scripts/trial.ts 22000 2       # which daily goals happen alone, and with a simple helper
npx tsx scripts/worlds.ts 5 1200 babel   # how a ready-made set of laws turns out
npx tsx scripts/fuzz.ts 100 1 1200   # random powers and laws, checking that nothing breaks
npm run history 42 2000   # print a chronicle in the terminal: seed, years
node scripts/play.mjs http://localhost:4173 .shots 90   # play Pantheon through the real buttons (after npx vite preview --port 4173)
npm run playtest smart 1,2,3   # let a bot play the Oracle (passive, random, greedy or smart)
```

## How it is built

TypeScript, React for the panels, and hand-written WebGL 2 for the map. There is no server.

- `src/sim` is the simulation. It runs in a web worker, about 3 to 8 ms per year. It avoids browser-dependent maths so the same link gives the same history everywhere.
- `src/game` is the Oracle game. A second worker plays futures forward to measure odds.
- `src/render` draws the map. Each pixel finds its own province, so borders stay sharp at any zoom.
- `src/ui` is everything else.

The [handbook](handbook/README.md) explains how it works, why it is built this way, and what comes next. `AGENTS.md` is the starting point for coding agents.

## Inspired by

Elsewhen grew out of things its author loves. None of their makers has anything to do with this project.

- **Games:** RimWorld, Dwarf Fortress, Civilization, and the type chart of Pokémon.
- **Books:** The Lord of the Rings by J. R. R. Tolkien, A Song of Ice and Fire by George R. R. Martin and its series Game of Thrones, and Lord of the Mysteries by Cuttlefish That Loves Diving.
- **Web novels and comics:** Omniscient Reader's Viewpoint by singNsong, and Nebula's Civilization.

The section Fiction has unofficial fan worlds after The Lord of the Rings, Lord of the Mysteries and Omniscient Reader's Viewpoint. Everything else in the game is its own.
