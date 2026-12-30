# Roadmap

Update this with every commit. Top of the list is what to do next.

## Now

- [x] Borders stay thin while the map moves on phones
- [x] Town pictures by age and size, people, carts, trains, ships and soldiers that move
- [x] This handbook
- [x] Sidebar of world events on wide screens (`src/ui/Events.tsx`)
- [x] Interface pass with motion and touch guidance
- [x] Ages to the stars: ten techs after space flight (11 free slots left in the masks), arks that land and write home
- [x] Worlds beyond grow, break free, shut their doors, take emigrants and bring the books back (`beyond` in `late.ts`)
- [x] Peoples that stand still, with a cause, a sign on the Cultures and Knowledge maps, a prayer in Pantheon and a cure
- [x] City views for the Orbital and Stellar ages
- [x] **Worlds other than Earth**, with magic or from nothing. See [worlds.md](worlds.md)
- [x] Switches for standing still, lost knowledge and luck in discovery
- [x] Lairs and wild animals as pictures on the map (`render/wild.ts`)
- [x] A power that wakes a monster
- [x] **Writing** (`sim/letters.ts`, `game/glyphs.ts`). Each language gets a script of its own, drawn by rule, with a sample of the language in it. Daughter languages inherit and bend the script. The page itself stays in English
- [x] **Ruins** (`sim/soil.ts`, `sim/ruins.ts`). Still open: old roads. What a fallen people leaves behind: towns built on older towns, old roads, things dug up, knowledge found again
- [x] **Encyclopedia** (`ui/Encyclopedia.tsx`, `render/life.ts`, `game/pages.ts`). Great works have pages too (`render/works.ts`). Every world has pages for its plants, animals, monsters, metals, lands, peoples and works. Every picture is generated: plants by L-system, beasts from a body plan, metals as crystals. Sandbox shows all pages. In the game modes pages start blank and fill in as the player's people meet the thing
- [x] **City maps** (`game/plan.ts`, `render/plan.ts`, `ui/CityMap.tsx`). A plan of each city from above, grown by algorithm from its history: streets, walls of each age, districts, market, temples, harbour, later grid streets and rail

## Later

- Balance both game modes again after the ages change
- Sound has never been checked by ear by its author. Music may be too loud or too repetitive
- More for the late game: rivalry in orbit, contact with people who left
- Wild animals on the map, from the generated wildlife

- [x] Smarter rival gods, bred offline, with a difficulty setting (`minds.ts`, `scripts/breed.ts`, `scripts/duel.ts`)
- [x] Other ways to win than Turn hearts (`scripts/worth.ts`). Plague fixed too. Still weak: splitting the crown, hatred, smiting
- [ ] Open question for the owner: rivals that learn from the player between games. Do not build it yet

## Known gaps

- Old links from before a simulation change lead to a different history

