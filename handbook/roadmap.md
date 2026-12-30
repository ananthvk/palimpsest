# Roadmap

Update this with every commit. Top of the list is what to do next.

## Now

- [x] Borders stay thin while the map moves on phones
- [x] Town pictures by age and size, people, carts, trains, ships and soldiers that move
- [x] This handbook
- [x] Sidebar of world events on wide screens (`src/ui/Events.tsx`)
- [x] Interface pass with motion and touch guidance
- [x] Ages to the stars: ten techs after space flight (11 free slots left in the masks), arks that land and write home
- [x] Peoples that stand still, with a cause, a sign on the Cultures and Knowledge maps, a prayer in Pantheon and a cure
- [ ] City views for the Orbital and Stellar ages. `skyline.ts` still stops at the Atomic age
- [x] **Worlds other than Earth**, with magic or from nothing. See [worlds.md](worlds.md)
- [x] Switches for standing still, lost knowledge and luck in discovery
- [x] Lairs and wild animals as pictures on the map (`render/wild.ts`)
- [ ] A power that wakes a monster
- [x] **Writing** (`sim/letters.ts`, `game/glyphs.ts`). Each language gets a script of its own, drawn by rule, with a sample of the language in it. Daughter languages inherit and bend the script. The page itself stays in English
- [x] **Ruins** (`sim/soil.ts`, `sim/ruins.ts`). Still open: old roads. What a fallen people leaves behind: towns built on older towns, old roads, things dug up, knowledge found again
- [x] **Encyclopedia** (`ui/Encyclopedia.tsx`, `render/life.ts`, `game/pages.ts`). Still open: pages for wonders and works, a deed for a full book. Every world has pages for its plants, animals, monsters, metals, lands, peoples and works. Every picture is generated: plants by L-system, beasts from a body plan, metals as crystals. Sandbox shows all pages. In the game modes pages start blank and fill in as the player's people meet the thing
- [x] **City maps** (`game/plan.ts`, `render/plan.ts`, `ui/CityMap.tsx`). Still open: battle damage by quarter. A plan of each city from above, grown by algorithm from its history: streets, walls of each age, districts, market, temples, harbour, later grid streets and rail

## Later

- Balance both game modes again after the ages change
- Sound has never been checked by ear by its author. Music may be too loud or too repetitive
- More for the late game: rivalry in orbit, contact with people who left
- Wild animals on the map, from the generated wildlife

- **Smarter rival gods.** Breed the weights of the Pantheon rivals with a genetic algorithm, offline, with a script that plays them against each other. Ship the winners as data behind a difficulty setting. Train ahead of time and ship the result. Learning from the player while they play is an open question for the owner, so do not build it yet. A neural net is possible but harder to explain to the player

## Known gaps

- Old links from before a simulation change lead to a different history
- The Oracle and Pantheon have only been balanced on Earth worlds
