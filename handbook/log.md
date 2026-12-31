# Log

Newest first. What changed, why, what was learned. Older work is in `git log`, whose messages say what each step added.

## A push no longer deploys

- Automatic builds at Cloudflare are switched off. `npm run deploy` builds on our own machine and uploads the result, when the owner asks. `scripts/commit.sh` only checks, commits and pushes now, without `live` and `hold`.

## Rivers as people live with them

- **Before this** a river was a border, some better soil and a cheaper road in one line of `findPath`. Nothing floated on it, nothing crossed it, and floods were one disaster among many. The owner called river travel fundamental, and it is: trade, towns, borders and wars all follow rivers.
- **Four laws** in `src/sim/rivers/`, each with a switch: `seasons` (snow, mud and rain shut roads for months, ice shuts rivers), `bridges`, `waterways` (goods by boat, ports, canals) and `rivers` (mud, floods, new beds).
- **Boats.** Routes look for the cheapest way with boats, oars or steam in mind, and a load that has to be taken off and carried costs extra. A boat goes faster with the river than against it. Between a third and a half of the routes of a world float for a part of their way in year 1500. Where loads change hands a town becomes a port and grows.
- **Canals** are dug where goods already go by cart from one water to the next, by whoever holds most of the way, and are forgotten when nobody uses them.
- **Bridges** come in eleven kinds, from two logs to a road that hangs from towers, chosen from what grows there, what people know and how wide the water is. Floods, battles and age bring them down. A bridged river guards nobody.
- **Rivers bury themselves.** Bare hills give mud, dikes keep it in the bed, and the bed rises above the fields until the river breaks out. Now and then it does not go back: it takes another way to the sea, `rechannelled` in `terrain.ts` lays the water of the map again, and what lived by the old bed dries up. The worst river of a world floods 20 to 35 times in 1,500 years and kills some millions, and rivers move 4 to 11 times.
- **On the map** boats keep to the river as it is drawn, roads go over it where the bridge stands (`src/ui/map/courses.ts`), and bridges, canals and what is left of a fallen bridge can be pressed. The page of a river counts its floods, its dead and how often it moved. The page of a place says for how many months the road is shut, and why.
- `scripts/rivers.ts` counts all of this for some seeds.
- Learned: a canal needed one owner for its whole way at first, and none was ever dug. Half of the way and no enemies on the rest is enough. Learned too: a list that is replaced in the upkeep and added to afterwards must be read again, or what is added is lost.

## Smaller empires, real capitals, and the last short lists

- **Empires.** What a court could look after grew in a straight line with roads and wires, so late realms could mind 550 provinces out of 4,100. More reach now helps less and less (`HOLD.tired` in `realm.ts`), and the usual capacity is about two thirds of what it was. It is a number of the law now, `regions.minds`. Over four worlds of 3,000 years the largest realm ever went from 46 to 34% of the land at 0.6 of the old capacity (0.65 was kept, and gave 28 to 32% over 2,400 years), with more giants that fall and more that come back. Peaks above that still happen and are short.
- **Towns.** The size of a town drew bread to it hardly more than in proportion, so the first five were alike. Now a larger town draws a little more than its share (`hauling.pull`, 1.2), and past some thirty million rents and long journeys turn people away. Without that second part one city grew to 81 million. The steepness of town sizes went from 0.63 to 0.72, where the Earth has about 1. Towns are still flatter than on the Earth.
- **Short lists.** `src/sim/occasions.ts` reads the place: what made a school doubt its magic, why somebody wakes the dead, what is said of a new painting, what two halves of a family quarrel about, what a far ark asks, what a party wears, how often a game is played, how a great building ends.
- `scripts/giants.ts` shows the largest realms and the towns of one world over time.
- Learned: a sweep that is stopped leaves its workers running. Look with `ps` before starting the next one, or two sweeps share the cores.

## Building changes with time, and no two towns share a skyline

- The owner saw the same towers in every town at an angle, in every age. Two causes. In the simulation, the first style of a people (from about year 100) still held most of its towns in year 2500: old styles never lost their pull, and a new one could only be named in seven ways, after which no more were born. On the screen, every building on a steel frame was drawn as one blue box, whatever its style.
- **Styles age** (`src/sim/building`). The older a style, the less it pulls. The young of a people take up its newest way once a second town has it. Seats of rulers and rich towns tire of a style first, and new tools give them a reason. A style is named after what is new about it or after the town where it began.
- **Plain and ornate take turns.** Each style puts a little more on the walls than its parent, until there is no room left, and then its children take it off again (`dress`, `turn`). Nobody sets a date for it.
- **Two peoples, one style.** Styles mix sooner where strangers rule. The walls and doors stay, the roof is the newcomers', and the colours of both are on the building. Only the ways of two different peoples mix. The chronicle said "put their roof on these walls" before without its being so. Now it is.
- **Three more materials for tall houses:** brick on a steel frame, pressed timber where there are woods, printed earth where it is dry. Glass is chosen less where the sun is strong.
- **Towers** (`src/render/city/towers.ts`) take their outline from the towers a people always built, their top from its roofs and their front from its patterns. Houses change with their age too: slits, then larger windows, floors that hang over the street, chimneys, marked floors, gardens on the roof.
- The small side view of a town used a roof chosen once per language. It shows the real style now.
- Taste has dice of its own (`diceFor`), so a change of fashion does not move wars and harvests from now on. This change itself does alter old worlds.
- The caption under it said “of glass” in every late town. It names what the town is really built of now.
- `scripts/town.mjs` opens the largest town in the real game at an angle, on a desktop or a phone.
- `scripts/angles.mjs` puts the same towns at several years on one sheet, `scripts/towers.mjs` shows every kind of tower. Learned: look at a town in three ages side by side. One picture at a time never showed that nothing changed.

## The endless refining is over

- The owner asked to stop once the game is at a reasonable level. The rules, the vision and the roadmap say so now, so that no other agent carries on by itself.
- `scripts/commit.sh` writes the page of the benchmark again when GitHub has pushed a newer one meanwhile, instead of stopping with a conflict.

## Vast faiths break again

- The worlds of 6,000 years in the deep run ended with one faith holding up to 82% of mankind. The Earth never had much more than a third.
- The cause was a turn taken by the year: each year one faith was asked whether it splits, and it was picked from all that ever were. After thousands of years most of those are dead, so a living one was asked once in a century or less. Now only the living have turns (`TURN` in `land.ts`).
- Any faith with a hundred thousand believers counted as a great one that leaves less room for others. With two thousand million people nearly every sect did. It takes one in a hundred of mankind now.
- When a faith holds more than a quarter of mankind, the realms around the one that breaks away go along if they are nearer to it than to the old holy place (`src/sim/splits.ts`). So faiths break by regions, as they did here.
- `scripts/faiths.ts` shows the great faiths of a world over a long time.
- The benchmark scores 96.8 with it, up from 96.2, which is within luck. It also named a town of 40,000 in an empty province: a flying city that had drifted over a desert, so the game was right. The known false alarms of V1 are listed in `bench/README.md`. On the way: a city that came down from its height or out of the ground is held to the size of its province again.

## The first deep run of the benchmark

- 80 worlds, 144,000 years of history, 96.0 on average, 48 minutes on GitHub, which wrote the result back by itself.
- One thing that cannot be: a province of a realm that had ended. A city joined a republic, and the same year the republic was absorbed by its overlord. The absorbing went by the count of the land from earlier in the year and missed the city. Whoever takes over, splits or breaks up a realm now asks who holds what at this very moment (`landNow` in `core.ts`).
- Also named: a ruler of 110 in a world of magic, most likely touched by a god like the two before, and three numbers that grew fast from very little (the bread of the largest town, the treasure of the richest realm). They grow with engines and level off with mankind.

## The late ages after mankind learned to grow

- Four worlds of 3,000 years score 94.7. Realms live 129 years on average there, for the first time within the range taken from the Earth. The largest realm ever holds 45% of the land, a little much.
- The workshop's hunt for numbers that run away now allows bread, smoke and armies to grow as fast as mankind does. V1 keeps its own rule, since it is sealed.
- How a council of realms begins and ends, and how an ark leaves, is read off the world now (`src/sim/late-told.ts`): who is at war, who is strongest, how long the ark will be on its way, what stands around the town.
- `scripts/laws-cost.ts` names functions without a name by file and line, and lists the dearest functions whichever law calls them. A late year takes 49 ms, and no function takes more than a twelfth of it.

## Mankind grows after steam

- The benchmark graded one number of the usual world worst: the fastest fifty years of growth after steam, 0.3% a year, where the Earth reached 2. A world held barely three times as many people two centuries after the first engine as before it.
- Stronger harvests alone brought little (sweep of `energy.harvest` in `scores/`), because an empty field was filled as slowly as in the age of the plough. So two things changed. Crafts of the age of steam and later give 2.5 times as much food (`MACHINED` in `core.ts`), and where there is medicine most children live, so people increase 2.2 times as fast while there is room (`CRADLE` in `land.ts`).
- In worlds of 2,600 years mankind now grows ten to thirteen times over within some centuries and then levels off by itself, as the land fills. Nothing needed a cap.
- The sea takes four times as much dirt before it is half foul, or it would have been a sewer in every late world. Warming was bounded already.
- The number of the law is `energy.harvest`, where 1 is usual. Two worlds from books that open in a late age got poorer fields, so that they open with as many people as before.
- The benchmark held the 30 worlds against the first good run: 96.4 after 96.2, which is luck. It found one thing that cannot be, believers in a faith that had ended. Heads are counted early in the year, and a faith or people counted out then may win a valley back before the year is over. `yearEnd` looks once more.

## What the first runs of the benchmark found

- **A trade route to a dead town.** A town that died after the merchants had made their round kept its routes until next year. `yearEnd` now drops them.
- **An elected ruler of 102.** The assemblies chose from the great families without asking how old anybody was. Now nobody is put on a throne whose chance to die within the year is above three in ten (`TOO_OLD` in `court.ts`). Rulers and nobles past ninety die sooner, and a ruler lives by the measure of their own people, not of the realm's.
- **The sea that ran away.** The benchmark follows every number of a world and reports one that triples again and again. The dirt in the sea did, on its way from nothing to a fourteenth of what the sea can take. It was never out of control, since a sea loses six parts in a hundred every year. It is now counted as a share of what the sea can swallow, so that the number says how bad it is.
- **Rulers of 111 and 118 in two worlds of magic are right.** A god touched them and gave them back up to forty years. The judges of V1 do not know that, and V1 is sealed, so the first good run was accepted with this reason. V2 should ask for `ruler.youth`.
- **The workflow did not write its result back.** A pathspec with a star matches files, not folders. It is `bench/v*/runs/*` now.

## Each map shows its own icons, and tells of itself
- The owner looked at the maps of terrain and biomes in the year 5000 and found them full of icons. Then refined it: each map gets the icons that fit it, the player switches kinds on and off for each map, the choice is kept, and a press tells what that map is about.
- `src/ui/map/signs.ts` is the table: nineteen kinds of icon, and the maps that show each by themselves. Land, climate, winds, riches, people, money, rule and languages show only names. Faiths has temples, knowledge its places of learning, trade its roads without the carts.
- The **Icons** button at the head of the maps (`ui/Icons.tsx`) has the switches, one for all, and one that brings back the usual ones.
- A press on a map of one thing opens the page of the place as that map sees it (`ui/Here.tsx`, titles in `map/here.ts`). The general page is one press further. A town opens only where its dot is. Before, a press anywhere in its province opened a town that could not be seen.
- `scripts/views.mjs` puts every map of one late world on one sheet, to look for crowding.
- Learned: a title and the line beside the pointer must read the same layer, or they differ by a rounding. And a sentence about a biome must hold on every world: "wet winters" was wrong for a place whose rain falls in summer.

## Calmer clips behind the title page
- One clip was choppy, with names that jumped while the towns slid along. While a film was taken only the middle sheet of the map was drawn for every picture. The land, the towns' names and the names of realms followed the camera only when a year passed, twice a second. Measured from picture to picture, every fifteenth one differed six times as much as the others. In the new films no picture differs more than half again as much. Now `loop.ts` draws everything again whenever the camera has moved, whoever moved it.
- Every shot is taken twice with the same camera and the same clock. One take shows every other change of the world, the other the changes in between, and the film fades back and forth. So borders, names and camps melt into the next ones. A take changes only while it cannot be seen.
- The camera glides at one even speed and hardly zooms, because towns and names appear and vanish at certain zooms.
- New scenes: mountains, woods and herds with the first camps (`wilds`), the first realms (`ages`), lights at night from 1750 on (`lights`), an early magic world (`magic`). Late ages are too full of signs for a background. The year moves on every one to three seconds, slowest where there are signs.
- `Backdrop.tsx` lets the next clip fade in over the last two seconds of the one before, also when another kind of world is chosen.
- Learned: drawing the land afresh takes almost three seconds a picture without a graphics card. `FILM.fine` in `gl.ts` draws it once, as finely as the film shows it, and then only moves it, which looks the same and takes a tenth of the time.
- Learned: the map only knows that the camera moved when it moved it itself. A script that moves it was not seen.

## A fixed benchmark, and calmer wars
- `bench/`: benchmark V1, with levels fast, normal and deep. Each run keeps every number of every world and is held against the last good run, seed by seed. Read `bench/README.md`. GitHub runs it (`.github/workflows`).
- `scripts/score/strife.ts`: finer measures of war. A realm was at war half of the time, but only 6% of people lived where it was fought. What was off was the length: 8.4 years on average.
- `readiness` in `src/sim/war.ts`: a war can end once somebody holds enough, once nothing has moved for years, or under a ruler who did not begin it. Number `diplomacy.peace`. Measured on 18 worlds: wars last 3.7 years, a realm is at war 32% of the time, realms live 104 years instead of 91, and nothing became duller.
- `scripts/commit.sh` takes in what others pushed before it pushes.

## Icons come from one baked picture
- The owner saw that the map draws its icons stroke by stroke and asked for them to be baked by a script. `npm run icons` paints 277 of them onto one sheet, and the map copies them from it. Icons in a realm's colour are put together once and kept. See interface.md.
- `scripts/draws.mjs` is new and counts calls to the canvas. It showed something larger: towns, places and names were drawn again with every small movement, about 25 times a second, on a map that stood still. Now only when something changed.
- A still map on a desktop screen, in the year 1100, zoom 16: about 4,450 calls to the canvas a drawing before and 1,080 after, 20 ms of script before and 5 ms after.
- While dragging there is no difference that can be measured without a graphics card (`speed.mjs`, about 400 ms a frame before and after): nearly all of that time is the land itself. Not tried on a real phone.
- Learned: do not write to a canvas that is drawn from in the same frame. A shared page for coloured icons made dragging slower, and small canvases did not.
- The owner made it a rule: rules 11 and 12 in `AGENTS.md`. `.githooks/pre-commit` bakes again when a commit changes a drawing, `npm install` switches it on, and `npm run check` looks too.

## Most risings are put down
- Realms lived 82 to 86 years on average, too short beside real ones. First guess: a winner keeps too much land. Measured on 32 worlds (`diplomacy.hold`), no effect, taken out again. Second guess: the number of realms is steady, so their age depends on how many are born. Every rising became a country, and half of those that the old realm fought died within 15 years.
- `src/sim/risings.ts`: a rising is weighed against what the crown can send: people, how well they hold together, distance, other wars, an empty treasury, a doubted ruler. Most are put down. That costs lives, is written into the scars of the town, and later rebels name the year. Mean life went from 84 to about 98 years, and nothing became duller except that fallen giants come back a little less often.
- `src/sim/grievances.ts`: rebels say why, read off where they live. `src/sim/bending.ts`: how a beaten realm kneels, and how it is absorbed later.
- Wars over forbidden goods: a seller fights one at most every 80 years.
- `scripts/realm-ends.ts` also shows how realms begin.
- Lesson: `townAt(...)!` crashed when the seat of a faith had no living town. Scoring many worlds found it, the tests did not.

## The most repeated lines give their reasons
- `scripts/repeats.ts` showed which sentences a world says most often: how strikes end, crownings by the temple, pay-offs at court, coups, lifted bans on feasts. Each now has two halves, and the second is read off the world: hunger, trade, who won the last time, what was asked, what is not forgiven. A coup goes the way of those who make it: soldiers, merchants, priests, the poor, a house.
- `src/sim/councils.ts`: a council of a faith meets about a question the faith has: a sickness, a faith that broke away, neighbours who pray elsewhere, a war among its own, new learning, empty temples, or what a rule means. The question also pushes towards strict or kind.
- Two Earth worlds of 6,000 years score 95.8 with nothing out of control. Largest faith (56%) is a little larger than the good range.

## Random presses reach every page
- `scripts/monkey.mjs` takes `--world "Middle-earth"` and `--open Lives`, and the mode `"Build a world"` stays in the world builder. Lives, the world builder (phone and desktop) and three worlds from books: nothing wrong.

## Made-up worlds measured, and three things that could not be
- The first scores of magic, fantasy and generated worlds: 90.2 for six of them, see `scores/`.
- They showed a ruler who was crowned before his own birth. A god who chooses a ruler makes the body young again, and did it by moving the birthday. Now the birthday stays and `Ruler.youth` counts the years taken off, forty at most.
- A town could hold more people than its province when the province emptied at a stroke. It empties with it now.
- `scripts/controls.mjs` waited for the year 3000, which a slow machine does not reach in time. The year 900 has enough signs to press. The signs of events were never gone.
- Halving how often a beaten realm vanishes whole does not make realms live clearly longer (89 and 95 years, luck explains 3.5). It makes wars longer and more of them, and fewer giants fall. So it stays as it is.
- What gods say when they want a pact, a tribute or a bribe was one of two sentences each. `src/sim/overtures.ts` puts it together from why they come (their largest town, a war between their peoples, your last miracle, fewer candles), the terms, and how that kind of god takes its leave.

## A history of every score
- The owner's rule: every evaluation stays in the repo with what had changed. `scripts/score/history.ts` writes each run into `scores/` and a table in `scores/README.md`. The other measuring scripts keep what they print.
- The runs of Dec 31 were brought in from the files of that day. For runs marked with a plus the commit is the nearest one by the clock.
- Two sets of scores cannot be compared when the way of measuring changed, so each line carries a fingerprint of it.

## Great plagues, and a mankind that can shrink
- Eight worlds measured side by side showed mankind growing for 1,300 years without one bad century. The cause was a mistake: a province caught a sickness with only the strength the neighbour had left, so every outbreak was over after five years, wherever it was.
- `src/sim/ills/outbreak.ts`: a province that catches it starts afresh, and each outbreak has its own luck in how catching and how deadly it is. Most stay in ten provinces. About one in ten walks across half the world and kills 3 to 12% of mankind. People are safe from it for about forty years, not seventy, so it can come back in the lifetime of the children.
- What people do against a sickness helps much less until they know what causes it. Before, home remedies had made plagues harmless by the year 900.
- When a great outbreak is over the chronicle says how many died, how many provinces had it and how long it took.
- People have children a little more slowly (`LAW.growth` 0.018, was 0.022), so that a loss can still be seen a generation later.
- Towns and first capitals are founded where a boat can land, if there is such a place next door.
- A dead realm could keep an old promise and march to war. Fixed in `blocs.ts`.
- The score: eight worlds of 1,500 years went from 89.9 to 93.9 when both are measured the new way. Measured the old way the version before stood at 80.2, so most of that jump is a fairer ruler: a river counts when it is drawn on the map, the worst fall is taken from the height to the low, and smoke that multiplies in the first centuries of steam is history and not a mistake.

## Every sentence in one place
- The owner saw that texts stood in several places, in tests and scripts too, so that a change missed some. Shared texts are now in `src/words` and `src/sim/words`, a page named after a law reads the name from the table of laws, and `tests/words.test.ts` fails when a sentence is written twice. [words.md](words.md) says what goes where.
- Tests and scripts share their worlds and their check for broken text (`scripts/setup.ts`), and one way to open Chrome and start a world (`scripts/browser.mjs`). `scripts/move-text.ts` does the moving.
- **Found on the way:** the proverbs about a drowned ruler and about the cousin with the mushrooms waited for sentences that had been reworded, and were never told. A play about a realm that was swallowed peacefully could not name who took it. Both work again. `pages.mjs`, `look.mjs`, `controls.mjs`, `title.mjs` and `steps.mjs` could not get past the title page since it was redesigned, and do now.
- No world changed: the fingerprints of nine worlds over 500 years are the same as before.

## Fewer short lists, and numbers of people said one way
- A rule of magic now comes from what was there that day (`src/sim/magic/rites.ts`): the way the sea lies, the weather of the country, a tradesman of the nearest town, a dead ruler. All of it is read off the province.
- Whoever marries into a ruling house, or meets a ruler outside the marriage, comes from what the realm has: a judge only where there is written law, an envoy only from a friend.
- Gangs are named after the hill, ford or marsh they live by. New worlds beyond the sky are named the way the people name towns.
- A game is misheard for a reason: another language, a war, a wedding, a priest.
- The second and later people to change their mind about a question no longer repeat the first one’s sentence. They say whom they had it from and how late they are.
- On a flat world, children no longer ask why nobody falls off.
- Machines and beasts on a throne no longer show human vices, such as a dinner that lasts a month.
- All sentences with thousands of people use `heads` in `src/sim/amounts.ts`. Before, a large number could come out as 14734,000.
- `scripts/sweep.ts` turns one number of a law up and down over many worlds and marks only what luck does not explain. Learned: three worlds move by up to seven points by luck alone.

## Titles of pictures come from who was painted
- Pictures of rulers, gods, battles, bad years, plants and beasts had three or four titles to pick from. `src/sim/art/sitters.ts` now weighs what fits: a ruler who lost looks away, a hungry war is remembered by its soup, a god who bears a sword belongs to a faith that does.
- Score of the last version: 91.2, was 89.7. The longest time without a great event fell from 381 to 116 years, mostly thanks to the records. No contradictions.
- The check for numbers without limit skips `w.records`, because a record copies an amount that is followed elsewhere.

## Never before
- **Records** (law `records`, `src/sim/records.ts`): the largest town, realm and faith, the deadliest and the longest war, the longest reign. The world is told when something goes far beyond the last one, with who held it before. Each takes more than the one before, so they get rarer by themselves. The first 500 years were too quiet: seed 3 had no great event between year 54 and 510, and has none missing for longer than 163 years now.
- **A mistake in `woven`:** a list of wordings that nobody had heard for long only ever gave its first half, because all of them counted as equally rested and the list was cut in two. With two wordings the second never came. Every law that builds its lines from parts has twice the variety now.
- **Names of faiths** say who gathers and where (`faithwords.ts`): the Tent of somebody on the steppe, the School of a teacher, the Shield of a faith that fights. Those who split off call themselves true, free, armed, old or reformed by what they are like. The words are in `gatherings.ts`, so that a sentence knows to put "the" in front.
- **How a wonder ends** depends on its town: salt wind at the coast, frost in the cold, the river, a crowd, a king short of money.
- **Deaths at court** come from the place and the time like all others, also when a spy or a brother had a hand in it.

## The whole context is in the repo

- What: `vision.md` has the owner's purpose in full and a table of which word is the latest. `decisions.md` has the reasons that were only in the chat. `requests.md` begins with the asks of the first two days and ends with what was built differently from what was asked. `lessons.md` gathers the mistakes that came back. `agents.md` is new, for Claude Code, OpenCode, Codex and several agents at once.
- Why: the owner will go on with other agents, and wants none of them to need the chat.
- **Fixed:** the hook that checks maths after an edit looked only at files directly in `src/sim`, not in its folders. The lint and the tests always looked at all.
- Learned: wishes that replace each other are the hardest thing to read from a list. Write down which one holds.

## Names, reasons and faiths that come from the place
- **Town names** are made from what the founders saw: `src/sim/placewords.ts` reads the ground, the rivers, the animals, the realm and its wars. Before, the first half of a name was one of twelve words, whatever the place was like. Languages have fourteen more old words (reed, marsh, ford, bear, deer, fox, crane, ox, thorn, palm, cloud, thunder, clay, cliff), each with a picture that a sign can begin as.
- **Reasons for war** over lost land and old defeats name the land and the war (`lostLand`, `oldWounds` in `pretexts.ts`).
- **The kind of a new faith** follows from the place and the people that found it (`faithkinds.ts`).
- **Late councils** are named after the town they sit in or the number that signed.
- **Fixed:** a war could outlive a realm that lost its last field at the end of the year. The head of a trading house could reach 93 and then buy a throne, because very old ones died no more often than old ones.
- **On screen:** the note at the pointer no longer covers an open page, and the first hints wait on a phone until the page is closed.
- `scripts/monkey.mjs` presses things at random in the real game and reports errors, bad text and pages that run off the screen: `node scripts/monkey.mjs http://localhost:4173/ Sandbox phone 70 3`. The first eight runs over four modes found no errors. Its last screenshot still found three things to mend, so look at that too.
- **What peoples say about old wars** is put together from the war itself: who began it, who lost land, who starved, how many died, how long ago it was, and so who is left to tell it (`src/game/hearsay-war.ts`). Before there were six sayings, and a test caught one of them twice in the same list.
- `scripts/tellers.ts` plays the same worlds with every teller and puts side by side what filled them.

## Works that are about something

- What a great poet writes is now about a thing that happened to that people, or that can be seen from the window: a war and who did not come back from it, a flood, a mad ruler, the refugees in the next street, a beast nearby (`src/sim/works.ts`). The more of it there was and the fresher it is, the likelier. The work is kept in `w.works`.
- A sage teaches the question on which the people is most divided, with the answer that is gaining there, and the pupils go home with the craft that was really found that year. A healer does what the knowledge of the time allows.
- Learned: a line about a cause is better than ten lines to choose from, because the cause is never the same twice.

## Real stories, playful games

- The story engine stays true to life. A game may bend laws, and only through `src/sim/bends.ts`, which names the mode it belongs to. The page of laws says so in words while such a game runs. `handbook/vision.md` has the principle.
- `scripts/pace.ts` plays the Pantheon with simple players and counts how often there is something to decide, how often the lead changes and whether somebody behind can come back.
- `scripts/stale.ts` lists the lines a history repeats most.

## A guide for the player

- What: `GUIDE.md` tells in plain words everything the game does: worlds, ways to play, what is simulated, powers, maps, pages and stories. No file names and no technical details.
- Why: the owner asked for one file to read to know all that is there. The handbook is for whoever builds the game.
- When a feature comes or goes, or one of its counts changes (laws, powers, maps, settings, kinds of building), change the guide too.
- Learned: the README still speaks of 27 powers and ten maps. The guide was counted from the tables in the code.

### Creation myths, and letters shaped by what they are written on

**What.** Every faith, hearth rites included, now tells its own story of the beginning. It is put together from the country its founders lived in, a family of gods grown from that country, and one of eighteen ways a world can be made. The page of a faith shows the story, the family, and what the faith remembers of real droughts, plagues and miracles, with what really happened underneath. Letters now take their shape from their material: wedges in clay, straight cuts in wood, curves on leaves that would split. The encyclopedia has a page of writing that shows every family of letters.

**Why.** The owner asked for myths that are generated and tied to the gods, and for writing that follows from the land.

**Where.** `src/game/myth/` (`place` reads the land, `family` makes the gods, `makings` holds the tellings, `deeds` turns events into legends, `tell` puts it together), `src/game/script/`, `src/sim/surfaces.ts`, `src/ui/Myth.tsx`. Settings are `cfg.myth`, in the world builder under Gods and stories. Read some with `npx tsx scripts/myths.ts <seed> <years> <nature> <how many>`.

**Learned.** Names of generated beasts are often plural or begin with a vowel, so a line should never need "was" beside one, and articles go through `an()`.

### Skies, constellations and calendars

**What.** Each world has a sky of its own, worked out from its settings: moons, wandering stars, a pale band and a few oddities. The real Earth has its real bright stars. Every people joins the stars it can see into figures named after its beasts, tools, gods and dead rulers, passes them to daughter peoples and lends them to traders. Calendars follow a moon, the sun, both, a harvest, a flood or a plain round of days. They slip, are mended, and spread with crowns and creeds. Eclipses and comets are real events that courts read as omens, until someone can foretell them. The encyclopedia has a page for the sky with a dome that turns.

**Where.** `src/sim/sky.ts` (what is up there), `figures.ts`, `calendar.ts`, `heavens.ts` (what it does to people), `src/render/stars.ts`, `src/ui/Sky.tsx`, `src/ui/CalendarWheel.tsx`. Read a history of omens with `npx tsx scripts/heavens.ts <seed> <years>`.

**Learned.** An eclipse that nobody rules under is worth no line of its own on the page.

### City plans with people in them

**What.** The plan of a city is redrawn with real roofs, gardens, fields and orchards of what grows there, and is alive: people on errands, carts, riders, trams, trains, boats, an army in years of war, smoke, birds, and lamps at night. Trades open when the town learns the tool they need and close when something replaces them. Quarters have names in the local language. Each city tells a handful of legends, every one grown from something in its records, with what really happened beside it.

**Where.** `src/sim/annals.ts` keeps the records and nothing in the simulation reads them. `src/game/citylife.ts` answers for the window, `citylore.ts` makes the legends, `trades.ts` the trades, `places.ts` the names. `src/render/plan.ts` and `src/render/city/` draw, `src/ui/city/stage.ts` decides when, `src/ui/CityMap.tsx` is the panel. People in the streets are a picture only, they are not simulated. The setting is Life in city plans.

**Learned.** Still things are painted on their own sheets once for each view, and only people are drawn every frame.

**Great houses, plots, alliances, spies, and temples against thrones.**

- `src/sim/court.ts`: every realm of some size has a court. Houses with seats in real cities, merchants, soldiers, priests, the poor, peoples within, reformers and claimants. Each has a leader with a nature, a weight, a mood and one wish that follows from its own condition. They ask, are paid, marry in, feud, plot, murder and rebel. An empty throne goes to the strongest claim, and the page shows the real odds.
- `src/sim/blocs.ts`: alliances sworn against someone, trade leagues and faith leagues, with a reason, terms and a way to end.
- `src/sim/clergy.ts`: heads of faiths, temple land, curses on rulers, captive heads, rival heads, and the law that parts temple from state.
- `src/sim/spies.ts`: rings of spies that steal, forge, get caught and get turned. Their grudges can rest on a lie, and the page tells the player the truth.
- `scripts/court.ts` counts it all, to see that courts are busy but not mad.
- Learned: measuring distance by hand breaks on a round world. Everything new goes through `apart`.

**What the ground does to you follows from slope, heat and water.**

- `src/sim/ground.ts` replaces seven tables that gave each kind of country a number by hand (harvest, walking, pasture, tired soil, fire, hiding places, and which goods lie where). Trees need water and a summer, grass takes what trees leave, heavy rain in heat washes soil out, standing water in heat breeds fevers. The name of a country (forest, steppe) is now only a name.
- New in the world: fevers thin out a people until it has medicine and kill armies from healthier lands, building is slow on slopes, mud and frozen ground, and herds sicken where the fevers are.
- Every place has a section called The ground that shows it.
- `scripts/ground.ts` prints what the laws make of each kind of country. The old tables came out almost by themselves, which is a good sign for the laws.
- Rule for later work: no table by biome in `src/sim`. Ask `m.trees`, `m.graze`, `m.sick`, `m.toil` and the rest.

**Great questions, and the shape of the world.**

- `src/sim/thought/questions.ts` is a table. Each question has an old answer, a new one, the skills that speak for the new one, and who loses by it. A new great turn of thought is one more entry. There are six: the shape of the world, whether it is the middle of everything, what makes people ill, how old the world is, whether kinds change, and whether machines should do the work of hands.
- Every people has a picture of the world that follows from its first home (`pictures.ts`): a tent for people of the grass, a leaf for people of the woods. Proof, neighbours and temples pull its mind about. Someone speaks first, some are burned, and one day a people changes its mind.
- It matters. Those who know what sickness is die less of plague, those who know the age of the world find buried coal sooner, those who fear an edge sail less far, and hand workers break machines until their people comes round.
- `voyage.ts`: the first ships round the world take a real way over open water, take years, and may not come back. On a flat world they find the edge. What carries a flat world is decided by its seed, it moves now and then, and the ground shakes.
- The encyclopedia has a page, Great questions, with drawings. `scripts/thought.ts` prints it all.
- No names of other people's games or books in the repo, by the owner's wish.

**Vices, virtues, and what faiths ask of people.**

- `src/sim/teachings.ts` holds about ninety teachings in eighteen sides of life, from food and burial to money, washing and strangers. Each suits some lands and temperaments and does something real: more or less food, children, sickness, trade, soldiers, ideas, unrest and building. A founder picks six that suit the place, a schism changes one and the quarrel is told, a joined faith takes from both parents, and a rule that hurts is one day read differently. A new teaching is one line.
- `src/sim/vices.ts` holds the seven vices and the seven virtues that answer them. Which ones a ruler has comes from their nature. They show now and then, change the realm, and give rulers their nicknames.
- Great beasts can now be envious and lonely too. A lonely one asks for a singer every winter.
- Learned: a file that sets something up when it loads, such as `court.ts`, must not be part of a circle of imports. Tests passed and the built site did not start. Always look at the build.

**Every kind of calamity.**

- `src/sim/calamity/kinds.ts`: nineteen kinds, one entry each, with where it can strike written as a rule about water, slope, heat, wind or magic. Floods leave good mud, blight takes lands that plant one crop, landslides like bare slopes.
- `invented.ts`: every made world invents a few of its own by joining a thing to a way of arriving, such as a tide of ink or a wind of teeth.
- `sea.ts`: ships are lost where the wind is strong and the water warm. Sometimes sailors are washed up on the wrong shore and bring a trade with them, and sometimes a whole fleet meets a storm on its way to a war.
- `gone.ts`: big, slow animals die out when people with guns fill their country.
- Towns that have been hit may build something against the next time. Faiths tell of the great ones in their stories.
- Encyclopedia page Calamities. `scripts/woes.ts` counts them.

### Nobody holds the whole world for ever

The owner saw one federation on the whole map of "Our own past" at year 2798, for the second time. A saved world and eighteen test worlds showed the same thing in every kind of world: one realm with 60 to 90 percent of the land from about year 1600, and then nothing for a thousand years.

**Why.** Many small comforts had been added since the last fix, and each took a fixed amount off the anger or the rot of a realm every year: calm buildings, thinking machines, new law books, a diligent ruler. Together they took off more than size could add. In the saved world the giant had rot 0.00, unrest 0.09 and a trust of 1.00 with 85 percent of the land.

**What changed.**
- `src/sim/regions.ts` is new. A large realm has regions around its chief towns. Each has its own wish to leave, which follows from distance, from being one of too many, from other people and faiths, from having been a country, from paying or being forgotten, from a proud chief town, from trouble at the capital, and from having no enemy left to fear together. A capital can grant self rule, a region can vote itself out in an age of votes or break away with a war, and the others watch. The realm page shows the regions and their reasons. It is a law with four numbers on the Laws page.
- Comfort now soothes a share of what is felt, not a fixed amount. Cures for rot reach only as many offices as the court can mind (`mend` in `realm.ts`), and a court that is only a rumour loses trust.
- Town trade could multiply itself without end, and one town had more people than there are atoms in a cat. Each trader now finds fewer people left to sell to (`thrive`), and a town with no water at all no longer reaches 40 percent of its size.

**Numbers.** Largest share of the land over about 3,000 years, before and after: Earth 50 and 90 percent, now 28 and 27. Continents 88, now 46 and 31. Magic 63 and 58, now 33 and 39. The giant of the saved world falls from 85 to 19 percent in 150 years. Check with `npx tsx scripts/giants.ts '{"seed":1}' 3000`.

**Learned.** A yearly "minus a little" is never a little once ten systems do it. Take a share instead.

### A click never zooms out

A click on a town, a person, an event or a creature flies near enough to see it (`CLOSE` in `engine.ts`). From nearer still the place is only put in the middle. Things on the road come to the middle when pressed. The camera also arrives when a slow machine draws too few frames on the way. The wide grey beams between great cities are now ordinary roads that join each town to the nearest.

### Lighter at high speed

- When years rush by, the colours of the land follow every year, and everything drawn on top of it is redrawn four times a second. Panels follow six times a second.
- Drawings of figures are kept in two halves, so that a full store no longer throws away what is in use.
- Speech, custom and belief move every other year in each province, twice as far. What a people knows about keeping food is worked out once a year and not for every load.

### Files opened again

A list with gaps came back from a file with nulls in the gaps, and a world opened from a file could stop. Gaps are now written as gaps (`bundle.ts`).

### Follow anybody, favourites, gifts and curses

- **Anybody in a story can be turned to.** Mothers, rivals and pupils have a Follow button. Two lives that know each other share one truth: who dies in one is dead in the other, and children of one marriage are born once (`lives/follow.ts`).
- **People of the history too.** Rulers and masters can be followed from their own page or from a list on the Lives page. The history decides what happens to them and when they die. The life only tells it from nearby. One more kind of person is one entry in `lives/ties.ts`. When a ruler dies, the page offers the next one.
- **Favourites.** Every page has a button that marks it. The marks are kept in the save, so they are there after leaving and in an exported file, also when everybody on them is dead.
- **Gifts and curses** (`lives/gifts.ts`), in the sandbox or with cheats: a brilliant mind, coins, a revelation, a stone from the sky, long years, a golden tongue; a sickness, bad luck, voices, being forgotten, no more lies. Each is one entry with what it does at once and the laws that follow. They are real: a genius works out a skill that the town did not have, a revelation is believed, laughed at or punished, a golden tongue may found a faith, and a sickness spreads. They are deeds like powers, so links and rewinding replay them.

**Learned.** Until now a life only read the world. A gift is the one exception, and it is safe because it is recorded as a deed of the player.

### Legendary things, and runes that say something

- **Relics** (`src/sim/relics/`): now and then a great master makes the one thing they will be remembered for. It has a kind (`forms.ts`: sword, crown, bell, mirror and so on), a metal with the place it was dug or fell, sometimes a stone, a reason, and a name in the maker's language. After that it is carried: inherited, taken at the end of a war, sold by a broke court, lost on a field, buried with a town, lain on by a beast, found by somebody digging a well, put behind glass. Every line of its road is written on the day it happens.
- **It matters a little.** The best weapon in a ruler's hand helps against beasts and on the field, and a crown makes a throne look more rightful. Three numbers on the Laws page.
- **Runes** (`relics/runes.ts`): the text is a real sentence in the maker's language, in the word order that language has, drawn in that people's own letters, with a word by word reading. Where the ground hums the words have force: an edge, a ward, a way home, quiet, a curse on whoever took it, luck. Statues have a line on the foot, made the same way.
- Links out of the encyclopedia now close it, because the page they lead to lay behind it.

**Learned.** A long life makes a long list. Runs of the same thing (heirs, wars won) are folded into one line that counts.

### No lorries for wizards

The map chose carts, soldiers, houses and lamps by how many crafts a country knows. Magic adds seven crafts, so a people with charms, wards and walking stones was drawn with lorries and factories while nobody in the world had steam. `standing()` in `tech.ts` now says how far a country has come: magic does not count, and nobody passes a stage without the craft that makes it (steam for engines, electricity for lorries, computers for pods). Where magic does the pulling the roads show that: carts drawn by a walking stone, or loads that float behind somebody.

**Learned.** A count is a poor stand-in for a fact, as soon as something else is counted too.

### Magic that makes sense

- **One idea, everything else follows.** A kind of magic used to be four lines drawn from four separate lists. Now it begins with a source (`magic/sources.ts`: heat, the ground, crystals, life, growth, sound, the tide, belief, dreams, starlight, beasts). The source says which ways of holding it can work and why, what it can do and how, where it stops, who pays, and how it goes wrong. A combination that would not follow cannot come up. A twelfth source is one entry that answers the same questions.
- **What they believe, and what is true.** Every kind has a page. For each people that does it, it puts their answers to four questions (what it is, where it stops, who pays, why it goes wrong) beside the truth. `magic/lore.ts` moves the answers: a first guess, half of it, the truth. Accidents make rules (“nobody works in the rain”), forgetting a rule by mistake shows that it did nothing, schools and doubt help, a strict faith can settle a question the wrong way again. What is taught to strangers changes on the way.
- **It counts.** Whoever understands more gets more out of it, wastes less, pays less and dies less.
- **A budget** (`draw`): magic that draws on the ground empties it for miles around and it takes decades to fill again. Heat and growth take it out of the soil. An empty place makes weak and dangerous magic.
- **Physics to be found** (`magic/force.ts`): each world has its own hour when magic is loud, a stuff that stops it, one that carries it, a part that is always lost and a time to recover. Peoples find these out one by one, and build rules on them that really matter.
- **Weather by magic** (`magic/rain.ts`): rain that is called is taken from the land behind the wind. The realm there notices.
- **Climate** in worlds that hum no longer follows the latitude alone. There are warm valleys in the snow.

**Learned.** Jokes that are picked one by one do not add up to an idea. Reading about how writers build magic, three things came back every time: the limits matter more than the powers, the price must follow from the source, and the best stories are in the gap between what the characters think and what is so. The third one is easy for a simulation, because it knows both.

### Shaping the ground
The Sandbox has two new hands under Powers: raise the ground and sink the ground, in three widths. A press is one push,
holding keeps pushing, dragging leaves a trail.
- **How it works:** each push is kept on the world as a place, a width and a number (`w.dug`, `src/sim/dig.ts`). The map is laid
  again from its first heights with every push on it, so shores, winds, rain, rivers, soils and sea lanes follow by themselves.
  `thaw` does the same, which is why rewinding, the odds and share links still work. `buildMap` was split in two for this:
  the heights, and everything that follows from them (`lay`).
- **What people do:** six in ten run uphill if there is an uphill. Towns drown, capitals move, realms with nothing left end.
  Roads and sea lanes that crossed the changed ground are gone. Land that comes back up brings the ruins of its towns with it.
- **Learned:** culture and faith of a drowned province must stay written on it, because homes and holy places point there.
  Pushes of one stroke wait for the deed `lay`, or for the next year, so that a stroke is laid once and replays exactly.
- **Left out:** looking at the past shows old borders on the new coast.

### Accidents, spoiled towns and secrets shown
- **Accidents** (`src/sim/accidents/kinds.ts`): thirteen kinds, one entry each, from a mine collapse to an obedient machine. An entry says what a
  town must have, so a town without a powder store cannot lose one. Anger, distance from the crown and a hurried ruler make them
  likelier. Care is learned: a disaster teaches the people it happens to, a little of that reaches those they trade with, and
  quiet generations forget. The broken power station moved here from the poison file.
- **Spoiled towns** (`accidents/marks.ts`): when an art of magic gets loose beside a town it can leave the town changed for centuries. What
  it becomes follows from what the art does: ice from weather, glass from fire, silence from minds, twelve in all. They are drawn
  on the map and can be clicked.
- **Show a secret** (`src/sim/visions.ts`): a power in the Sandbox and the games. One person sees a thing happen, such as black dust that
  burns. If they know enough, somebody makes the craft it leads to. If not, their people make something else of it, by what they
  are like, and the picture stays with them until it is of use, sometimes for centuries.
- Two numbers on the Laws page: how often accidents happen, and how often loose magic leaves a mark.

### Marriage, inheritance and wars inside a house
- **Customs** (`src/sim/family/customs.ts`): each people settles five questions: how to marry, who pays, where the two live, what a child
  born outside a marriage is worth, and who inherits. Seven ways to marry and seven to inherit, one table entry each, chosen from
  herds, narrow valleys, war, trade, crowding, letters, temper, descent and what the faith teaches. Every fifty years they may think
  again. Sharing out crowns too often makes a people turn to the eldest. Ruled by enough children, they turn to somebody named.
- **Families** (`family/index.ts`): every ruler has partners who come from somewhere (a tied crown, a house at court, a town), children with
  names and tempers, secrets that come out, brothers and sisters. A succession follows the custom. Those passed over may leave,
  die of a window with a high sill, or raise half the realm. Shares split a realm in peace. A child on the throne gets a regent.
- `civilWar` takes a leader, so the rival crown is now a named brother or sister. `hooks.next` settles a succession.
- Shown on the page of a realm (names can be followed as a life) and of a people. A followed heir who is crowned goes on as a ruler. Ordinary
  lives marry by the same customs. Towns with ships, soldiers and money may get a street of paper lanterns.
- Real peoples have none of this: nothing is made up about how they marry.

## Coal and oil from the deep past

- `src/sim/oldworld.ts` walks from 560 million years before year 0 to today when a map is made: seas rise and fall, the crust drifts through other climates, mountains are not there yet. Coal is laid where a wet forest stood just above the sea, oil on the floor of a warm shallow sea. What is covered lasts, what is lifted wears away, and where plates fold the ground the oil is gone.
- The same numbers decide what shows at the surface (`soils` in `terrain.ts`), what waits deeper and how deep (`deep` in `seams.ts`), and what the page of a place says about its past (`src/game/oldground.ts`). So the text cannot disagree with the map.
- In worlds with magic great beasts go to a few places to die, and what is left of them is what those peoples burn. Where the world has extinct beasts, the page names one.
- The real Earth keeps its true fields. A dug map keeps what lay in old ground.
- `scripts/old-world.ts` prints how much of each there is, how deep and how old, and draws it.

## Land that sinks is remembered

- Before, a town whose ground was lowered was deleted from the map with one line. Now it is under the sea (`sunk` on the town, `src/sim/drowned.ts`, law "Towns under the sea").
- On the day: those who got out settle in the town that will have them, in a quarter of their own (`runFrom` in `flight/`). The faith of the shore explains it, the ruler is trusted less, and merchants count the ways that are gone.
- For centuries: boats row out as long as somebody is alive who lived there, nets bring up tools of the trades the town had, lost relics come up, bells are heard, scholars prove that it never existed, and with steam a diver goes to look. What the town knew and the shore does not is learnt then.
- It enters myths (`sunk` and `risen` in `game/myth/deeds.ts`), cults, the list of calamities and the page of the town, which is drawn with the water over it. When the ground is raised again the town comes back, and the descendants come to see it.

## Fewer lists, more causes

- Secrets of crafts come from the craft, the people and the place (`learning/secrets.ts`), names of outlaws from the country they hide in and what they are known for (`outlaws/names.ts`), and reasons for war from what really lies between two realms (`pretexts.ts`): kin over the border, a river, raids, old grief, a bad harvest, arms.
- Two things that could not be: allies at war, because an alliance could be sworn during a war, and a ruler of one house in a realm of another, because a shared crown passed on without its house. Both are fixed, and the score would report them.

## Names on the water

- What: oceans, seas, gulfs, bays, straits, lakes and great rivers have names on the map, and a page each when pressed: who calls it what and why, who holds the shore, which towns lie on it, which waters join it. Town and province pages say which waters they lie on.
- How: `src/sim/waters.ts` cuts the water into pieces by its depth and by how the land holds it. `src/game/waters.ts` lets every people on the shore name it in its own tongue after what is there: the cold, the fish, the side of the sky it lies on, the oldest town, whoever lives across, or what lives in it. The map shows the name most people use, so it changes when the shore changes hands.
- On the real Earth and in the worlds of fiction the known names stand, spread out from known places.
- A shore without people has no name yet.
- `npx tsx scripts/water-names.ts 3 700` prints all names and reasons of a world.
- Learned: cutting by shape gives a wrong map of the Earth, since the Red Sea and the ocean beyond are one basin to the numbers. Known names need known places.

## No oil in the land of dragons

- What: in worlds of magic, oil, uranium and rare earths have names and a meaning that belong there (`src/sim/underground.ts`), such as oldpitch or giant's tears. The Earth keeps its own words.
- The encyclopedia lists a metal or a stone only once somebody has a use for it.
- Why: the owner found it odd to see an oil field among dragons. The stuff is the same to the laws, only what people see in it differs.

## Ordinary people come from their town

- What: `src/sim/trades.ts` knows what people do all day in a town, from what lies and grows around it and what its people know. Painters use it for titles (`src/sim/art/titles.ts`), and courts for who marries in and who else had a child with the ruler. These were lists of eight before.
- It also ended a mistake: pictures of a woman reading a letter in lands where nobody could write.
- Children and siblings at court die of what is around them, like rulers do.

## Storytellers

- What: a world can be told by somebody (`src/sim/tellers.ts`, chosen on the first page or in the world builder). The playwright lets a tired world rest and stirs a quiet one. The gambler throws dice for every law. The weathercock turns every two hundred years. The gardener, the crow, the gossip and the clerk lean on some laws for good. Without a teller nothing changes.
- How: a teller only changes how often laws let things happen, through the same numbers as the page of laws. Nothing is made to happen. What the player set by hand goes first. Its mind is kept in `w.telling`, so replays and saves agree.
- The page of laws says who tells the world, its mood, and which laws it leans on.
- `npm run score -- 1-4 3000 earth teller=playwright` judges a world with a teller.

## Worlds that hold up over thousands of years

- What: a script now scores a world by numbers (51 of 100 at first, 87 after this round, seeds 1 to 4 over 3,000 years on the Earth map). The causes it pointed at were put right, one by one:
  - Bread travels (law `hauling`), so towns can grow past what their own province feeds.
  - A realm without land ends in the same year, a capital that was lost moves, and a war ends when one side is gone (`src/sim/yearend.ts`).
  - A new state takes over the town that stands there and does not found a second one in the same place.
  - A realm with roots is harder to swallow whole. More of the winners take a slice and a peace.
  - Fewer people die in wars and in broken supply lines, and those who do are taken from the land they lived on.
- Rulers die of what is around them (`src/sim/ends.ts`): a hard winter, a river, the doctors of their time, a horse, an enemy at court. A murder may look like an illness in the chronicle.
- Learned: nearly every bad number came from a mistake in a law, not from its setting. Look for the cause first.

## A light first page

- What: behind the first page plays a recording of a world and no world is worked out there any more. Phones held upright get a narrow cut, and whoever asks for calm or saves data gets a still.
- `node scripts/clips.mjs` makes the recordings from the game itself, with a clock that waits for every picture, at 2560 by 1440 and 30 pictures a second. `node scripts/clips.mjs ages cut` only packs one again. Run it after the map changes its looks. A new shot is one line in SHOTS and one in `src/ui/clips.ts`.
- Learned: a map full of fine lines needs a high CRF. AV1 at 61 is a fifth of the size of 38 and looks the same behind a page.

## A score for long worlds

- `npm run score` runs worlds for thousands of years and judges them by 28 numbers with ranges from the history of the Earth, by things that cannot be, and by amounts that run away. See [scoring.md](scoring.md).
- First result, four worlds of 3,000 years: 51 of 100. What pulls it down: realms live 80 years where 200 is usual, wars kill several times too many, towns stay at 8% of the people after steam, printing and steam can arrive in the same year, two of four worlds lost nearly nine tenths of mankind in one century, and nine kinds of nonsense.
- `scripts/steps.mjs` and `scripts/title.mjs` drive the game in a browser. They were kept outside of the repo until now.

## Watch

- A button Watch in the sandboxes. Everything but the map goes away. The map flies to where something happens, time crawls while one reads it, and then runs on to the next thing. Look closer opens the page of that event.
- `src/game/scenes.ts` picks the scene: importance, faces from the last scenes (so one thing leads to another), a change of kind, freshness. `src/ui/watching.ts` keeps the time and the camera.
- Balance of both games measured again with bots, no change needed. Pantheon, seven worlds: a skilled bot wins five, doing nothing or only answering prayers loses all (four worlds). Oracle, four worlds: 412 renown on average with skill, 81 by guessing.

## Worlds that begin in a later age know what they know

- A world set to begin with the ideas of a later age (Steam, Sun and gardens, or any chosen age) no longer invents writing, coins, banners, wells and tactics for the first time in its first decades. `taken` in `src/sim/fiction/before.ts` marks what follows from the crafts it begins with, and the peoples have letters on the first day.
- Worlds without a chosen age are unchanged.

## News takes its time

- Every town page tells what the town has heard from far away, how long it took to come, through how many peoples it passed and what it had become by then. One press shows what really happened. News that is still on the road is listed too, and how much never arrives at all.
- `src/game/tidings.ts` works out the quickest way for a messenger from everywhere to the town: on foot, on horseback, along paved roads, by ship, by rail, along a wire, through the air. A front between two realms at war slows it down. It changes nothing in the world.
- The page keeps the chronicle, not the worker. `ask` sends the recent large events along (`evs`). The test passed without this and the browser showed an empty list.
- Days per province are a guess, kept in one table (`DAYS`).
- About real peoples, news arrives late but unchanged.

## The guide for writers knows the newer systems

- New chapters: people who went to look (their notes from the road, and what they told at home) and people before the court (what was heard, the verdict, the truth). The chapter on peoples has what they say about their neighbours, with the grain of truth in it.
- Where the peoples are real, the guide gives only numbers for them. Before, the fiction world on the Earth of today called real peoples quick or slow to fight.

## The encyclopedia has shelves

- Twenty-seven pages stood in one row of buttons. On a wide screen there are now five headings, and under them the pages of the one that is open. A phone keeps its grouped list. Both read the same table, `GROUPS` in `Encyclopedia.tsx`.

## A few loud lines in more ways

- Read three worlds of seventeen hundred years. No line comes back more than about fourteen times in one world. The three loudest ones (a beast that is refused its tribute, a forbidden game, a heaven that falls) have more wordings now.
- A hero who drank from a beast is no longer followed by the wrong form of the verb.

## Trials

- New law `trials` (`src/sim/trials/`). Now and then somebody stands before a court because of a law that runs in that town. What they are charged with follows from the laws and from what is wrong there: hunger makes thieves, anger makes speeches.
- The world settles first whether they did it. The court only hears hints, which point the right way more often than not. A stranger is believed less, a judge can be paid, and where the law allows torture people confess. Who judges is itself a law (`courts`).
- A wrong verdict can come out years later. Then a realm may forbid forced confessions, end the death penalty or lower a punishment, with the name of the person as the reason in the book of laws. A crowd that thinks somebody guilty walked free can make a punishment heavier. This uses the new `amend` in `statutes.ts`.
- It ties into gangs (their people are charged, and they pay judges) and strikes (whoever led a lost strike may be charged with what they said).
- Every case has a page. It shows what was heard and asks the reader for a verdict before it says how it was. Towns, realms, the encyclopedia and the story finder ("The wrong name") show cases.
- Tuning: the first version told of a case almost every year. Now it is about one in five years, and small fines are rarely told.
- Lesson: sections on a page fold by themselves on a phone. Whatever appears as the answer to a press must not be a section.

## Circles are looked up, not measured

- `disk` in `land.ts` visits every province within some reach. It measured the same circles again hundreds of thousands of times a year. It now remembers them for each map. Fingerprints of nine hundred years are the same as before.
- People who flee look at a map of this year's battles, drawn once a year, and no longer compare every town with every battle. A battle now counts in its own province and the ones next to it. The law `flight` costs about half of what it did.
- Measured with `scripts/laws-cost.ts`. The rest of the year is spread thinly over eighty laws, and no single one is worth a trick any more.

## Worlds that begin in modern times behave like it

- A new state among people who can read about rights is a republic or a nation, declared in a town hall, not a clan with a chief. This also holds for empty lands late in any world.
- In the worlds of fiction nothing that everybody already knows is "the first anywhere": buildings, ways of fighting, villages. Lands away from the coast have also heard of boats, so nobody has to steal them or be given them by a god.
- Clans no longer walk about where books are printed.
- When a god sends a genius with something the same people already know elsewhere, it is told as a teacher who brings it.
- Forts in the worlds of fiction are "Fort X", "X's Hold" or "X's Watch". Before, a fort of a king was only called by the name of the king, and the text said that somebody opened the king from inside.
- Lesson: read the first sixty years of each ready world. The laws were written for a world that starts with a bonfire.

## What one people says about the others

- The page of a people has a new part, "What they say about the others". Each saying grows out of something in the world: how the others differ most from them, the last war between them, a tall tale a traveller brought home, or a people nobody has been to see.
- A button shows what there is to each saying. A writer gets the gossip and the truth beside it.
- Left out wherever the peoples are real: in "Our own past", and in the world of fiction that is set on the Earth of today. That world also showed made up traits, dress, marriage customs and tales for real peoples. It does not any more. The rule is one function, `livingPeoples` in `src/game/living.ts`.
- Files: `src/game/hearsay.ts` (the sayings, one table per trait), `src/ui/Hearsay.tsx`. It reads the world and changes nothing, so old links stay the same.

## Worlds that begin at year 0 could stay frozen

- Pressing a world before the title screen had finished its own 700 years left the worker believing that it was still warming up. Worlds that begin later cleared that by themselves. Those that begin at year 0 (the worlds of fiction, "Among the gods") never moved. On a slow phone this must have happened nearly every time.
- Fixed in `src/sim.worker.ts`, and `tests/worker.test.ts` now talks to the worker as the page does.
- Learned: start worlds in the browser scripts by pressing the buttons of the title page, not only through `elsewhen.start`.

## Refugees say what they ran from

- People who flee now name the two armies, the winter or the sickness they left, in some fifteen ways, and only large groups are news for the whole world. Droughts, cattle plagues, paper, banners and new capitals got more wordings.
- Over 1,600 years in five worlds 29 to 33% of late lines use a wording that was used before. It was 43% this morning.

## Rich and poor

- New law `classes` (`src/sim/classes/`). Each town has a distance between rich and poor. It follows from who owns the land in its realm (`economy/dues.ts`), how large the market is, and who holds together. A plague makes hands dear and closes it a little. Above a point people begin to mind, and unrest grows.
- People of one trade that is really done in the town band together (`jobs.ts`: fourteen trades, one entry each), pay into a box, and stop working for things of their own, or for bread when there is none. They win, get half, are starved out, or soldiers fire on them, which depends on the ruler.
- Where there are printers or telegraphs a strike can spread until a whole realm stands still, at most once in 45 years. If the ruler signs, it helps every town of the realm.
- Pages: a section for towns and for realms, a tab in the encyclopedia, a crowd with a flag on the map, a new kind of story.
- Learned: the first numbers gave a general strike somewhere every five years. Read the count, not only the lines.

## Long pages have topics

- The sections of a page are grouped by topic in `SECTIONS` (`src/ui/extra.tsx`), so a new section also needs a topic. A row of those topics stays in sight at the top of the page, and a press goes there (`src/ui/Topics.tsx`). Topics with nothing to say do not show.
- On a phone a page can be enlarged to most of the screen. The game remembers it.

## Stories: two new kinds, and a page that does not read like one story

- The story finder has two new kinds, in `src/game/dramas/horizon.ts`: somebody who left and somebody who went after them, and a traveller whose book is better than the journey was.
- Every kind of story now has two to four ways to say what it is about. A kind that has just been told steps back in the list. A faith that has died is no longer said to be still repeating anything.
- Poisoned ground is only a hint on the map of everything. The map of the land shows it in full.

## More ways to tell the common things

- Plagues, new peoples, vassals, stolen art, colonies, great poems, bought heads of faith, dead gods' heavens, joined faiths, great works, wars of gods, locusts, heat, tides and loose magic got four to six more wordings each.

## Journeys, and the world as each people knows it

- New law `journeys` (`src/sim/journeys/`). Somebody leaves a town to see what lies behind the part of the world their people knows. A ruler, a house of trade or a faith pays, or nobody does. They move over real ground, note what is really there, are held as spies by enemies, die of things that fit the place, stay somewhere, or come home.
- Coming home widens what a people knows, may bring one skill that was ordinary elsewhere, and makes the home market a little richer. Whoever is missed for five years may be searched for, and found alive or not.
- Some travellers exaggerate. The page shows the notes as they were, and at the press of a button what was told at home.
- `src/ui/Chart.tsx` draws a map in ink on old paper from any set of ways or known squares. It is used on the page of a journey and on the page of a people.
- Nobody sets out from a town that can fly. By then nothing is left behind the horizon.
- Learned: a list of short remarks repeats within one book unless each book remembers what it has said.
- Middle-earth: the ring is no longer unmade in the first years. Nobody takes up that road before the shadow has grown long. In 16 worlds the earliest is now year 20, it was year 2.

## News stops being news

- Reading the years 1500 to 2300 of two worlds showed that late centuries repeated themselves far more than early ones: one line came back 177 times. An older measurement had stopped counting early and hid it.
- `heed` in `src/sim/core.ts`: a telling that was heard too often lately goes down one step, from the chronicle to the small notes. Half of an old story is forgotten in 60 years. Wars and what shakes the whole world may be told more often. Nothing the player does as a god is touched.
- A town gets a new name at most once in 60 years, and one that the world knows rarely.
- More versions for renamed towns, banned feasts, books that cross borders, heads of faiths, vassals, why regions leave, forts that fall, quarrels of houses, accidents and dirty rivers.
- The line used most in 800 years: 92 before and about 21 now in an ordinary world, 177 before and about 34 now in a magical one.

## The map breathes from far away

- In late centuries every town is large enough for a sign, and a phone showed a carpet of them. A sign now asks for up to three quarters more room from far away (`CROWD.air` in `src/render/places.ts`), so neighbours gather into one larger sign until the map is closer.
- On a phone the name of an age ends in dots when it is long. "The Age of the Parliament of Peoples" had pushed the year under the row of maps.

## A page for every war

- `src/game/war/` answers with one war: sides, what it was over, what was foretold, how long, how many died, how it ended, and the letters that were kept. A ruler writes in a manner that follows from who they are (blunt, smooth, pious, dry, grand, mad or plain), about what the war is really about. A soldier writes home from the side of the border the army is on. Before anybody could write, a messenger learned it by heart, and nothing in it speaks of paper.
- The letters are made in the page and never touch the simulation. They may only use what the records say. In a world with real names there are none.
- "Wars" in the encyclopedia lists those being fought and the worst of all time. The page of a realm lists its own. The name of a war in the chronicle is a link now (tag `w`).
- Linked names were buttons, and the inside of a button is one block. In a narrow column every long name began a new line. They are plain text with the role of a link now, so prose flows.

## More ways to tell what happens often

- Fourteen more prophecies in `src/sim/divine/omens.ts`. Each is true whichever side wins, and each has an ending for a victory, a defeat and a draw. How the question is put varies too.
- New lists for crowns that split, crowns that go to a cousin and plants that are allowed again (`state-told.ts`), and for what powers look like from below and beasts that fight (`miracles-told.ts`). In worlds with many gods the same five sentences came back up to sixteen times in 1,600 years.
- A name with a full stop after it keeps the full stop on its line. Before, a line could begin with one.

## News and stories about the new laws

- The story finder knows three more kinds of story: a quarter that still speaks of a town nobody alive has seen, a company for hire, and a house of trade. They are told from the records of the three, in `src/game/dramas/road.ts`.
- The news of a town reports strangers at the gate, a failed house with an office there, and soldiers for hire, each as the ruler wants it told and as it is.
- Whoever follows a captain or the head of a house no longer has the same name as the one just buried.

## Houses of trade

- A new law, `traders` in `src/sim/traders/`. A family in a rich market with coins and writing puts cousins in the towns along the roads and lends to kings who are at war or short. Each has a fortune and a trust. A king who does not pay, an occupied office or a bad bet on a price takes trust away, and below a certain point people come for their money. When a house fails, every market it was in suffers, and so do the houses that shared a town with it.
- Other ends: a ruler in debt takes everything, or the family buys a small throne. Faiths that forbid interest make kings refuse sooner.
- A page of its own in the encyclopedia, a part of the page of a town, and "Whom it owes" on the page of a realm.
- `src/sim/rise.ts` is how somebody who was not born to it gets a throne, for captains and bankers alike.
- Balance in four worlds of 1,600 years: 28 to 43 houses each, of which 3 to 17 failed, 8 to 18 were robbed and 1 to 4 took a throne. The first version never failed, because it only lost what it had lent and earned more than that everywhere else.

## A market that fed on itself

- For about an hour the live site had a fault: old quarters of people from elsewhere multiplied the trade of their town each year, with no limit, and with several of them in one town the trade grew for ever. By year 1600 one town had more trade than there is money.
- `thrive` in `realm.ts` exists for exactly this: whatever helps a large market helps it less. The quarters and the lucky relics use it now.
- Found by accident, while looking at numbers for something else. The stability script, the fuzz and `tests/sane.test.ts` now look at the largest market and the largest town.

## Soldiers for hire

- A new law, `companies` in `src/sim/companies/`. A long war ends, the treasury is empty, and part of the army stays together under a captain. It looks for a realm at war that has money and is close enough, and adds to its strength, at most half again. Unpaid, it goes over to the enemy, takes its wages out of a town, is given land, or its captain takes the throne of a small realm. Idle, it shrinks, plunders, settles or is broken up. Two companies on two sides sometimes agree that nobody gets hurt.
- It begins with coins and ends with the atom. On the page of a realm ("Soldiers for hire"), on the map as tents with a yellow flag, and in the chronicle.
- Balance in two worlds: about 60 companies in 800 years, 14 to 16 captains on a throne. A plundered town also sends people running, which nobody wrote down as a rule.
- Learned: being hired is their daily bread, and the first version told it every time. Now only when it changes the odds, and one time in four otherwise.

## People who run

- A new law, `flight` in `src/sim/flight/`. When a town is sacked, burned, starved, sick or told how to pray, part of it leaves. They look for a town that is near, large, quiet and full of people like themselves. Some die on the road, some are turned away at the first gate.
- They live in a quarter named after the old town. They teach the town what they know if it is ready for it, are liked more or less, go home when it is quiet there, are driven out when the town is angry, or are from there one day. A people of another faith and speech can stay apart for centuries. That is worth something to the market.
- Shown on the page of a town ("From elsewhere", with those who left it), on the page of a people ("Far from home"), as tents on the map for six years, and in the guide for writers.
- Balance: in two worlds between 4 and 6 of 100 people alive had run at some time by year 1500, summed over all years. About one in ten dies on the way. It costs 1.1 ms of a year of 29 ms at year 1200.
- Learned: the first version told all of it and filled the chronicle. Only large groups and one in four of the small ones are told now.

## The lines that came back hundreds of times

- Four histories of 1,600 years were read with names and numbers taken out. "Is founded at" stood there 486 times, "ends, takes provinces from" 193 times, and 45 other lines more than 14 times. `src/sim/state-told.ts` now tells foundings, peaces, funerals, conversions, the end of a house and the birth of a people in parts, and `src/sim/divine/told.ts` does it for shrines. A founding looks at the river, the beach, the well, the pass and the herds. A funeral looks at the years, the wars and the land of the dead ruler.
- The most common line now comes back 23 times in the same four histories.

## First sermons that fit the place

- The birth of a faith was the line that came back most in five long histories: one of nine, always, and "comes down from the hills" was said on plains too. `src/sim/sermon.ts` now looks at where the founder stands: a mountain, a desert, a beach, a river, a forest, pasture, winter, an angry town, armies nearby, a very large town or a very small one. It then quotes the first rule of the faith, and says how it is taken, by the side of life the rule is about.
- To add an opening, say when it is true and how it goes.

## Scenarios and rings on the map

- In the worlds of fiction the map shows what is going on: a dashed circle and a notice over each running scenario, as wide as the law reaches, and a gold band over the town where rings are kept. Hover or click for what it asks, when it ends, or which ring it is.
- They are two more entries in `src/game/sites.ts`. A realm keeps its rings in one town, so it gets one mark for all of them.
- Learned: the capital of a realm is a cell, not the number of a town. A test now lists everything on the map in all three worlds for 90 years.

## Moves of your own in the worlds of fiction

- The page "About this world" has a part "What you can do here". In Middle-earth: put the One Ring somewhere else, bring it to the fire, strengthen or weaken the shadow, keep the elven ships in the harbour, and let the shadow come back once it has fallen. In Lord of the Mysteries: hand somebody the next potion, make somebody lose control, start a stranger on a path, let a sealed artifact out. In the world of the Star Stream: open a scenario, send coins, pay the probability of a constellation, silence one.
- Each law offers its own moves (`src/sim/fiction/moves.ts`), so a new world brings its own. A move is a deed: it is saved, shared and replayed. In the games it needs cheats.
- `tests/moves.test.ts` makes every move in two copies of a world and compares them.

## Worlds of fiction, read from end to end

- New towns are named in the manner of each people, from words of the land as well as from founders, with several endings: Snowlow, Nettleford, Tatharlond, Whale Reef. There were too many Upper, Lower and New. Towns on the real Earth have more endings too, and real names are no longer smoothed: Alfredton, not Alfedton.
- A colony of people with a real tongue no longer calls its land "eagle" in English.
- In worlds that begin with steam or later nobody has to discover that the world goes round the sun.
- Revolutions and long walls are told in more ways. A wall no longer runs from a town to the same town. The Free Towns take, not takes.
- Learned: run these worlds with `scripts/fiction.ts`. A world made without the opening of its pack looks right and is not: elves died of old age in year one.

## A first move in the Pantheon, and fewer lines twice

- For its first three miracles a new god is told one good thing to do: where people already half listen, where its own people live, who rules them. One press does it (`src/game/counsel.ts`). A playtester had not known where to begin.
- Floods, storms, waves, quakes, washed up sailors, lost arts, joined faiths, haunted fields and tactics learnt from defeat are told in more ways. They were the lines that came back most often in 1,600 years, 20 to 33 times each.
- Four long worlds (earth, magic, creatures, generated) ran with feasts and games, and nothing was out of range.

## Feasts

- A new law, "Feasts" (`src/sim/feasts/`). A people keeps days for what its land gives (harvest, thaw, shoals, first rain) and for what happened to it: a war won, a sickness that let go, a town lost, a ruler gone, a preacher. What is done on the day is picked from a table by its land and temper.
- The true reason stays on record. People forget it after a few generations, later if they can write, and believe something better. Priests take a feast over for their founder. The page of a people shows what they say beside what it was.
- Under a calendar that does not look at the sun a feast wanders through the seasons. The page says by how many days. Nobody planned a harvest feast in the snow, it comes from the calendars.
- Rulers of another people forbid such days, and an angry town can end the day in stones.
- The newspaper has a feast now and then, and the guide for writers has three for each people.
- Learned: the first version put 338 riots into 1,500 years, because every ruled people could riot every fourth year. The same day now needs 40 years before it goes wrong again.

## How a people speaks

- Every people now has a section "How they speak": the order of its sentences, what is said on meeting, to a guest, on parting, as an insult, when things go wrong and at a grave, word for word, and a dictionary of 100 words that can be searched. Mixed tongues say which words came from the other side.
- What is said comes from the land and the times (`src/game/tongue.ts`). Those with little rain wish each other water, those at war say "still standing, I see". Where nothing presses, each tongue has its own taste.
- The guide for writers has the phrases too.
- Learned: the first version gave most peoples the same six lines, because nothing pressed on most of them. A small taste for each tongue mended it.

## Games cost less

- A people now keeps a list of its own games. Looking through all of them for every people had grown to 2 to 4 ms a year late in a history, and is 0.6 ms now. A year around 2000 takes about 46 ms in a magic world. No single law stands out any more: the dearest is towns with 9%.

## Regions that leave together

- Why: worlds with several kinds of people could keep one realm on more than 30% of the land for 600 years. Its regions did want to go, and went, one every ten years. Each was alone, and was conquered again.
- Regions with a strong pull now write to each other. When one leaves, others may go in the same year, and they swear to help each other. It is the slider "How often regions conspire".
- A treasury with more than twelve years of taxes in it leaks to the court, and the court rots a little. It used to grow to forty years, and paid for every reconquest.
- Over 2,400 years, worst share and years above 30%: creatures seed 8 from 65% and 644 years to 40% and 54 years, creatures seed 3 from 44% and 200 to 42% and 116. Great empires still happen (55% in a magic world around 1750), and come apart within a century.

## Pages from the past

- While the map looks back, a page can now be read as it was then, with one button. It stays that way while the timeline is dragged, so one can open a realm and watch its page change by the century. Something that did not exist yet says so.
- How: every century is kept whole for rewinding. `E.then` is the century to read in, every question carries it (`at`), and the worker answers from the kept world (`answerThen`), which steps in for the world of today for the length of one answer. Any page built on `useAnswer` or `useDetail` gets this for nothing. Whatever a page takes from `E.f` or `E.pols` is of today, so leave it out when `E.then` is set.

## Games

- New law "Games" (`src/sim/games/`). A people makes up a game from the ground it lives on: where, with what, what one has to do, how many play, and one rule that strangers never believe. Neighbours along the trade routes copy it and get something wrong, so games have families. Each has a name in its people's own words.
- Where three or more realms play the same game, a town invites them, for a reason read off the world. Every few years they meet. Meeting mends a little between the realms, costs the host money and fills its inns. Things go wrong there: a cup with something in it, benches on fire, a player who asks for a room and does not go home, a realm at war with the hosts that stays away. A meeting ends when nobody comes three times.
- A hard ruler may forbid the game of a people in one of their regions. It becomes more loved and is played after dark.
- Pages: every game has its own with a drawing of the field, the peoples who love it, its meetings and what others made of it. Peoples, towns, the encyclopedia, the news of the day and the guide for writers show them too. Links in texts use the tag `y`.
- To add a ground, a thing, an aim or a rule, add a line to a table in `kinds.ts`. To add something that can happen at a meeting, add a line to `TURNS`.
- Learned: copying with a mistake every third time made 250 games in 1,500 years and no game that many realms shared. At one in five there are still many, and one to three meetings a world.

## Clearer play in two modes

- Oracle: after a miracle every open prophecy says what the deed did to it, as in "Anoint a hero in year 524 helped this one: from unlikely to very likely". It is measured, not guessed: the same 16 futures with the same dice are run from just before the deed and from just after it. Differences under three runs in sixteen are left out, because they are as likely to be luck.
- Among the gods: the page where one chooses what one was before also lists the pasts that are not open yet and what would open them (`src/game/waiting.ts`). In year 0 there was one choice and no word about more.
- Balance played again with bots, Pantheon, six worlds each: doing nothing loses all, miracles alone win one, answering prayers alone wins one, both together win all six. Oracle: skill earns about three times the renown of luck.
- Learned: comparing two measurements taken in different years mostly compares dice.

## Small news told in parts

- The lines that came round most (ships lost, bread running out, cures, new calendars, letters in metal, holy plants, dying faiths, leaking heaps, marches, craft begun again) are now put together from parts in `src/sim/small-told.ts`. In a magic world of 2,000 years the most used sentence fell from 115 times to 36, elsewhere to between 32 and 57.
- Twenty-eight more buildings have several reasons for being built. A reason may not speak of another town that already has one, because the line is also used for the first anywhere.
- Learned: four test runs at once push three long tests over their limit of a minute. Run them alone before believing them.

## The fourth playtest

Looked at house, land and realm pages, lives, stories, the world builder, the book of ages, the encyclopedia, the laws, the town news and the first minutes of the Oracle, the Pantheon and Among the gods, on a desktop and a phone.

- Fixed: a people who write from top to bottom had their realm name stacked down the page header. It now stands in a narrow column beside the name.
- Fixed: two living incarnations could share a name. A newcomer takes the next free name in the books, and no dice are rolled for it.
- Fixed: the book of ages and the news said "Clans of X conquers Y" and "Sadinian Kingdom wins land". War results are bare names, so the articles are added where they are printed (`game/outcome.ts`).
- Fixed: a claimed bloodline ran the name into the year, as in "Tsomuth579".
- Fixed: a wall newspaper said a realm with a plural name "is finished".
- Fixed: the title page led with the button for bringing in a file, and did not say which buttons start a game. It now has two headed lists and one line for newcomers.
- Fixed: the pantheon did not say how it is won where the people is chosen. The hint among the gods pointed to a panel "on the right", which on a phone is at the bottom.
- Seen, not changed: on a phone the row of speeds lies over the lower part of an open page. The end of a page can still be scrolled into view, but about 45 pixels of reading room are lost.
- Seen, not changed: in Among the gods, "Become a god" in year 0 offers only "Something from outside" and does not say that more will come.
- Learned: a word in another script is never broken, so anything written downward needs a limit on height, not on signs.

## A guide for writers

- The menu can save a guide to the world as a plain text file: sky and calendar, magic, peoples with their homes, clothes, food and weddings, a small dictionary and lists of names for each language, realms with their courts, laws and feuds, towns with their tales, faiths, gods, creatures, famous things, outlines of stories, loose threads to begin from, and a timeline.
- It lives in `src/game/bible/`, one chapter a line in `CHAPTERS`. It reads the same pages as the panels, so that the two never disagree. The names come from dice of its own, so writing the guide leaves the world as it was (`tests/bible.test.ts`).
- Learned: pages written for the screen leave out full stops, because the panel sets each line apart. `said` in `write.ts` puts them back.

## The news of the day
- **What.** Every town has news: a crier on a barrel, a notice on the wall, a printed sheet, a newspaper with columns, and in the late ages a feed. It tells of the war, the bread, the sickness, the new ruler, the neighbours, with prices and small notices.
- **Bent, and by how much.** Who rules, whether there is a war, and what the ruler is like decide how freely people may write. In a lost war the army "has moved to better ground, which happens to be behind it". A button turns the page over and shows what is really the case.
- **How.** `game/gazette/stories.ts` is a table. An entry says how large the news is and tells it twice, loyal and plain. The plain version holds only what the world holds. Reading the news changes nothing (`tests/gazette.test.ts`).
- **Left out** in "Our own past", where nothing may be made up about real peoples.

## Speed in long games, measured
- **A year late in history** (about 2,400, medium world, this shared machine) takes 41 ms, against 28 ms around year 1,000. No law takes more than a tenth of it. Towns are the largest part, because there are more of them.
- **On a slowed phone screen** three quarters of the time is drawing by the graphics layer, which here is played by the processor and says little about a real phone. Our own code is about a seventh.
- **`scripts/speed.mjs` works again.** It opened the game by buttons that have changed. It now starts a world directly, takes a year, and ends after six seconds of dragging.
- **Not known.** How it runs on a real slow phone.

## Pages that fold on a phone, and towns with names of their own
- **Folding.** The page of a large realm was about twenty screens long on a phone. Its sections now fold up to their headings, the first is open, and what somebody opens stays open on every page of that kind (`ui/folding.ts`). The sections themselves know nothing of it, so a new one folds too. On a wide screen nothing changes. The events in the chronicle at the end show ten, and the rest on request.
- **Two towns, one name.** A language with few sounds ran out of short names. The younger town is now New, Upper, Lower or Little something.
- **Towns that touch twice.** When great towns that had grown into one shrink and meet again, that is a small line and not the same wonder.
- **Worlds from books are old on their first day.** They had coins and law books, and yet built the first granary anywhere in year 2 and won the first iron in year 5. Their towns, drains, schools, furnaces, herbs and banners now have the same eighty uncounted years behind them (`fiction/before.ts`).

## A chronicle that repeats itself far less
- **What.** Sieges, ends of realms, tribute, revolts, burials, hungry armies, raids, declared wars, weddings and quarrels at court, vices and virtues of rulers, crimes in towns and the reasons for buildings are told in many more ways. Most are now two parts that are put together, so a handful of old lines became several hundred.
- **Measured.** In a chronicle of 1,400 years the most used sentence of a court came 83 times and the most used one now comes about 54 times. In a chronicle from year 200 to 1,400 the most used sentence fell from 44 to about 25 in 1,200 years. The number of different shapes of sentence rose from 4,379 to over 5,500.
- **A town keeps its reason.** Why a town built its wall is chosen once from the town and the building (`town/whys.ts`), so the chronicle and the page of the town agree.
- **Third playtest.** About forty faults in text and layout were found and fixed, see the entry beside this one.
- **Learned.** Look for the event that happens most, not for the line that reads worst.

## Third playtest

- What: played the three worlds of fiction, a magic world at year 2400 and an Earth at 2600, at desktop and phone size, and looked back with the timeline. Fixed small faults in the text: myth grammar, lines that began with a small letter, words like "temple" used as money in worlds of fiction, repeated rows, and a few sentences that did not parse.
- What: a part of the game fetched late (encyclopedia, town plan, builder) now says so if it cannot be fetched. Before, the screen went blank, which a new version would do to any page left open.
- What: the buttons for leaving the past no longer cover the list of world events. A made up word that is rude gets one more vowel.
- Learned: `scripts/hash.ts` folds the text of events, so any change of wording changes it. Folding only year and kind showed that 500 years of nine worlds run as before.
- Learned: rebuilding under an open page is a quick way to find what a deploy does to a player.

## The handbook read again and put right
- **What.** Architecture now lists all systems and where they live, simulation says how they hang together, worlds, modes, interface and the roadmap were behind and are true again. The skills for adding a law and checking worlds name the newer tools.
- **New.** `handbook/laws.md` lists all laws with their numbers. A script writes it from the same table as the page of laws in the game, and a test fails when it is out of date.
- **Learned.** A list that a person keeps by hand falls behind within a day of fast work. Where a table exists in the code, write the page from it.

## Lives that history happens to
- **What.** People who are followed now meet the large events as who they are: a wrecked town, a finished wonder, a change of gods, a new realm, the coming of a court, a first invention, a calamity, the end of a war. A mason leaves a name under a stone, a healer still has forty of them in a barn after the peace, a child remembers only the shoes. A wreck can take the house, and somebody with it.
- **Later.** What somebody was there for is kept. Decades on it comes back once, and the last page says what they had seen: the wreck of their town, two wars and a change of gods.
- **How.** `src/sim/lives/witness.ts` has one entry for each kind of event: how to tell from the world that it happened here this year, lines for anybody and for seven sorts of work, what it does, how it is remembered. The life only reads the world, so history is the same with or without it (`tests/lives.test.ts`).

## Cut a town open
- **What.** The page of a town or ruin has "What lies under it": the ground cut open, newest layer on top, down through every older town it stands on. A layer ends where houses began to be built of something else or where the town was wrecked, which leaves a black line. In each lie the things made, lost or buried in those years: tools, altars, plague pits, foundations of wonders, graves of people who are remembered, and lost treasures. Pressing a layer tells about it and opens the plan of the town in the middle of that time.
- **How.** `src/game/dig.ts` reads the town records, scars and building log, `src/ui/Dig.tsx` draws it as one SVG. Thickness comes from how many people lived there how long. It is asked for only when the section is opened.
- **Tests.** `tests/pages.test.ts` runs one world and checks that layers follow each other without a gap, that causes only point backwards, and that comparisons never speak of nobody.

## Two peoples side by side
- **What.** The page of a people has a row of its neighbours. Choosing one, or anybody else in the world, opens a page with both next to each other: descent, language, shared borders, who rules whom, their wars, the two at home, character, clothes, food, buildings, faith, marriage, money, metal, words, and what only one of them knows. What is the same is said once, at the end.
- **How.** `src/game/pair.ts` has a table of rows, each a title and a function that reads one line off the world. A new subject is one row. `src/ui/Pair.tsx` draws it. The id of the page holds both peoples (`pairId` in `refs.ts`).
- **Learned.** Neighbours who split a century ago really are alike: same clothes and houses, other marriage rules and words.

## Why did this happen
- **What.** Revolts, collapses, wars, defeats, plagues and first inventions keep the causes that decided them, with the share of each. The page of such an event says why it happened, and under each cause come the earlier events that stand behind it. Those with causes of their own have a "Why?" too, so a fall can be followed back for centuries. A realm that is gone says why it fell.
- **How.** `src/sim/reasons/` reads the numbers that decided the event at the moment it happens. Unrest is a sum, so its parts are shares. Chances are products, so each factor is weighed by its logarithm against its usual value. `src/game/reasons.ts` has one sentence for each cause and says where to look for what stands behind it. It never touches the dice, so no world changed.
- **Limits.** The shares are real. The earlier events are the ones that fit best by realm, place, kind and time, so they are "before this", not proof.
- **Learned.** Over half of the strength in most conquests is plain numbers. Money, tiredness and a half god on the wall decide the rest.
- **To add a cause.** A term in `sim/reasons`, a line in `game/reasons`. When the formula in `realms`, `war` or `invent` changes, change its mirror too.
- **Tests.** The long tests of the world now run side by side in files of their own, sharing `tests/world.ts`.

## Sentences that were used eight hundred times
- **What.** `scripts/stability.ts` runs many worlds side by side and complains about any number out of range: a lasting giant, too few realms, numbers that are not numbers, a world that goes on differently after being put away, slow years, and one sentence used too often.
- **Found.** Fifteen worlds of 2,600 years, three of each kind: all replay exactly, no broken numbers, the largest realm rarely above half the land and never for long. But in worlds with magic two sentences about granaries were used over 800 times each, and one about a useless cure 500 times.
- **Fixed.** `woven` in `core.ts` builds a line from parts, each chosen from the half that rested longest. Failed harvests, useless cures, lost raids, cut supply lines, burning towns, lessons from defeat, holy wars, new capitals and independence now use it or have more ways to be told, and the parts depend on what is true: whether the store is nearly empty, whether the cure did harm, which fire it is, who holds the old capital.
- **Less often.** A town tells of its granary once in 80 years. A people that has seen through a cure does not take it up again for two centuries. A half god that joins a war for the second time is not news again.
- **Measured.** The most used sentence went from about 330 uses in 1,200 years to about 40 in 900.
- **Learned.** Taking always the oldest line of every list runs two lists of the same length round in step, so the same halves meet for ever.

## A second playtest: the past, the phone and the pages nobody opened

Found and fixed:

- While looking back, the buttons to return or rewind sat under the row of maps and could not be pressed. They now stand above the speed buttons, and the pop-up notes about today stay away.
- Pages opened while looking back told today's numbers without saying so. They say so now.
- On a phone the panel buttons took two or three rows. They are one row that slides sideways. The name of the age no longer pushes the year out of sight while looking back.
- Alliance names on a phone were about 8 pixels high. The ring is tighter, the letters larger, and the margin grows with the longest name.
- Years under the energy and waste charts were about 6 pixels high, because words inside a scaled drawing shrink with it. They are words in the page now (`ui/Years.tsx`).
- A ruler could have "come to rule at -13": a god who anoints a ruler moves the birth year. No age is given then.
- 73 laws made a phone page of eleven screens. A row of the kinds of law jumps to each.
- Sentences: "a innkeeper", "It gives to come when the horns are blown", "Rose against Thusamish Principality", "And 1 lesser towns", "Aoi and Aoi are still standing", "Gimlusam, in Gimlusam", "after they are gone" next to "she", "0% of it is moved", "0.00 divine points", and years written as bare numbers.

Learned:

- Scrub the timeline before calling a layout done. The past has buttons of its own that no other view shows.
- `scripts/hash.ts 500 3` gave the same nine fingerprints before and after, so the sentence changes in `src/sim` did not move any history it covers.

Still open:

- A town or realm page is very long on a phone. Folding the lesser sections would help.
- While looking back, pages still show today. Showing the year on the map would need the simulation to answer for past years.

## Possible futures use several cores
- **What.** Odds of prophecies, "what did your deed change" and "read its stars" run their futures on several helper workers at once (`src/futures/`). A machine gets one to six of them: two cores are left for the page and the world, and machines with little memory get at most two. None is started before there is work for it.
- **Why.** The owner asked whether the simulation could use more than one core.
- **How.** `oracle.worker.ts` hands out runs by number. A run depends only on its number, so the answer is the same for any number of helpers. `tests/futures.test.ts` checks it with answers coming back in any order.
- **Measured.** Same answer with one helper and four in a real browser. The gain here was small (2.4 s to 1.9 s for eight futures) because this machine has four cores and also draws the page on the processor. A real machine with more cores was not measured.
- **Decided against: one world's year split over cores.** See decisions.

## Laws got cheaper
- **What.** A medium world with every law on, around year 1000, went from 37.6 to 30.2 ms a year. Growth of peoples went from 3.9 to 1.6. No world changed: fingerprints over 500 years are the same.
- **How.** The usual numbers of laws are looked up once. Factors that are the same for a whole culture, faith, realm or pair of realms are worked out once, not per province. `scripts/laws-cost.ts` shows what each law costs.
- **Learned.** No law takes a tenth of the year now. What is left is a hundred small ones.

## Gods against engines

- **What.** `src/sim/divine/engines.ts`, the law "Gods and engines". Every realm stands somewhere between the two, by what each has done for it and to it. At the ends it takes a side, and in the middle, after sixty calm years, a few learn to run one on the other.
- **Why.** The owner wants divinity and technology to clash in every way, balanced so that neither always wins.
- **How it balances.** Each side is weakest when it has had its way. Engines make smoke, glowing ash and accidents, which cost them trust. Gods that let their strain out on their own people are remembered for it. Gods hear less where engines run (`God.heard`), and new ideas come slower where altars rule (`curious`). A god can put out every lamp of a realm. A realm can put up a mirror for prayers, or fire a rocket at a god, and mostly regret it.
- **Measured.** People-weighted lean over 2,000 years of one magic world: 0.14, 0.08, 0.12, 0.34, 0.51, 0.62, 0.55, 0.35. Four other worlds ended between 0.41 and 0.67 at year 1250. No world ran to either end.
- **Learned.** The first version made nearly everybody friends. Taking a side has to make that side pull harder, or nobody ever does.

## Waste, and eighteen ways to be rid of it

- **What.** `src/sim/waste/`: six kinds (`kinds.ts`: sewage, rubbish, smoke, hospital waste, glowing ash, dregs of used mana) and what towns do with them (`ways.ts`: fields, river, sea, drains, cleaning, gas, heaps, lime, burning, sorting, tall chimneys, filters, paying somebody poorer, pools, vaults, unmaking, offering it to a god). `places.ts` moves the dirt: rivers carry it down to the next town, the sea keeps it, heaps grow, burn, slide and leak.
- **Why.** The owner asked for the price of development, with sickness, flies, poorer countries that take it, and some of it turned into something useful.
- **How it joins the rest.** Smoke and ash follow from what a realm burns (`Hearth.mix`). Dirt makes a town smaller, crosser and iller, and decides which sickness comes: flies with rubbish, fever with sewage. Knowing what sickness is makes people mind more. Burned rubbish and gas are a source in the energy table. Magic can unmake it, which wears out the ground and leaves dregs. A god can take it, and loses power and some of its people's zeal.
- **Measured.** Four worlds to year 1100 are about 12% smaller with it than without. Before the odds were turned down, one world had 1,800 heap disasters in 2,500 years.
- **Learned.** The cheap way always won until a heap got dearer the larger it was. A limit on the cheap thing did more for variety than any bonus on the others.

## Playtest, interface pass

Walked through the title page, builder, Pantheon, Oracle, the gods mode, the daily challenge, the panels, the encyclopedia and the four natures, at 1280x800 and at 390x844. No page errors seen. Sound, real touch and speed on a real phone were not tested.

### Fixed

- A master dropped from the records led to an empty page. It now shows what the chronicle says.
- A gang's trades were a bare comma list.
- On a desktop the last four map layers could not be reached with a mouse.
- A phone had no way to replay, and the menu told it which keys to press.
- The encyclopedia's 21 buttons filled half a phone screen, and tabs could open part way down.
- Names around the alliance ring were cut off.
- The builder's six start buttons took three rows on a phone.
- Panel introductions ran in a narrow column. The list of stories could be added to favourites.
- Our own past showed made up tales about real towns.
- The daily challenge showed ". 704 years left."

### Not fixed, worst first

1. Our own past still makes things up about real peoples in the chronicle (real Earth, seed 7, year 300: "The Japanese have not met a stranger in living memory. Nothing new is made, and nobody misses it", and a like line about the Medes). Rule 7 forbids it. This is in `src/sim`.
2. Our own past gives real towns great works with invented names (same world: a "Silent Cathedral" at Harappa).
3. "Deed done: Babel" pops up on opening almost any late world, the real Earth included, though the player did nothing.
4. Old masters are pruned from the records while the chronicle still links to them (seed 7, year 1200: 161 lines carry such links).
5. On a phone the top of the screen is three rows of buttons, and the map gets little room once a sheet is open.
6. The names in the alliance ring are very small on a phone.

Numbers 1 to 3 were put right when this was merged: real peoples get plain sentences, real towns get works with plain names, and a deed needs twenty years of the player's watching.

### Learned

Drive the engine with `window.elsewhen.start` and `select` to reach pages quickly, and paste screenshots into one sheet to check many at once.

## Three worlds of fiction

### Middle-earth and the way to add others

**What.** A section "Fiction" on the title page, a generic way to open a world from a file of data (`src/sim/fiction/`), Middle-earth as the first, two laws of its own, and a page "About this world". See [fiction.md](fiction.md).

**Why.** The owner wanted favourite books as playable worlds with their real names.

**How.** A pack holds the land, peoples, realms, towns, words and starting numbers. The rest is the ordinary simulation. Every hook does nothing without `cfg.fiction`. `scripts/hash.ts 500 3` gave the same nine fingerprints before and after.

**Learned.**

- A world that begins with states and writing has to begin with letters, laws and class of state in place. Otherwise the first seven years are one long revolution.
- The first version had 440 million people. A pack now says how much its fields give.
- Turning off the made up forms of rule also emptied the titles of the books that ideas are built from, and that broke a world after 296 years. Only the long run showed it. Worlds of fiction now use the ordinary ideas.
- A preview server moves to another port without a word if its port is taken. Two screenshots showed somebody else's build. Use `--strictPort`.

### Lord of the Mysteries

**What.** The second pack, with churches and gods on the first day, and the law of the paths.

**Why.** The owner asked for beyonders, sequences, gods and the countries of the book.

**How.** Gods of a pack now sit in the ordinary sky (`gods.ts`), so prayers, wars in heaven and the page of gods work for them. The paths keep a fixed amount of power each. `before.ts` runs three laws for eighty years before the first day.

**Learned.**

- An old world is full of firsts that should have happened long ago: the first coin, the first calendar, the first law. Running the usual laws in advance is better than faking their results.
- Law years below zero break `year % n === 3`. JavaScript keeps the sign.
- Faiths with proper names must not merge. The joined names were nonsense.
- One amount that is only moved about gave rarity, hunts, vacant thrones and dangerous leftovers, without a rule for any of them.

### Omniscient Reader's Viewpoint

**What.** The third pack, with constellations, nebulas, scenarios and incarnations.

**Why.** The owner asked for the gods of that book, their companies and its system.

**How.** The constellations are ordinary gods with a second account beside them: coins, story, probability and the person they back. Their miracles are the ones gods always had, and the law reads the list of them and sends the bill.

**Learned.**

- With a low price nobody ever ran out of probability, and with a high one everybody was silent all the time. It is worth watching how often a limit is met before trusting it.
- A person whose god was gone was still listed as backed by it. Whatever points at a god has to be cleared when the god falls.
- Rulers from a pack had no children, so the first throne fell empty in year 2 and the country broke in half. They have heirs now.

**Still open.** Player powers of their own, such as opening a scenario or pouring a potion. A map of the scenarios that are running.

## Towns and ruins tell their story

- **What.** `src/game/townstory.ts` writes the whole life of a town as chapters, one for each realm that held it: who ruled, what was built and why, what wrecked it, plagues, faiths, names, legendary things made there. For a ruin it also says why it ended and what has happened since. A press on fallen columns on the map opens the page at once.
- **Why.** The owner wants to click a ruin and see its history and everything else. The page only had two dates and what lay buried.
- **How it stays true.** `annals.ts` now writes down how things stood in the last year of a town (`c.last`), because the land forgets: fields recover, wars end. No law reads it.
- **Learned.** A border town changes its prayers and its masters every few years. Told one by one that is noise. Only faiths that lasted twenty years are told, and short reigns are folded into the chapter they interrupt.

## Worlds that stop at an age, steam and sun, and energy that fits

- **Knowledge can stop.** `cfg.age` (see `src/sim/ages.ts`) holds the last age whose ideas can be had, and how much everybody begins with. Nothing else is held back. It is a setting on the title page and in the builder, off by default.
- **Or take another road.** A road is one row in `ROADS`: ideas it reaches early, ideas it never has, and what they are called there. "Steam and brass" and "Sun and gardens" are roads with a few changed laws and ores. Nothing that happens in them is written down anywhere. An idea that does not exist in a world is no longer asked for as a step to the next.
- **Does it go stale?** `scripts/stops.ts` over 2,500 years of a medieval world: 17 to 28 realms, the largest never above 36%, about 110 to 180 new realms, 320 to 400 wars and 5 to 17 new faiths in each five centuries. It keeps living. New ways of saying things do run low after a thousand years, there and everywhere else.
- **Energy is a choice now** (`src/sim/energy/choices.ts`). Each source has the most it can give and a price, and a realm takes the cheap ones first but leans on none for more than about two fifths if it can help it. Coal and oil get dearer as fields empty, and stay empty after a fall. Sun depends on the sky. Atoms need ore, and nobody wants them after one has burned. Mana comes out of the ground that hums, better for those who know magic, and the ground tires.
- **Why atoms used to win everywhere:** knowing fusion gave a realm as much as it asked for, for nothing. In magic worlds atoms were a source although the same idea there is a word that unmakes things. Now a magic world runs on a third to two thirds mana, and its other late source is its tame stars. Print any world with `npx tsx scripts/power.ts 2 2500 magic`.

### Lessons

- **Never write to the map from the simulation.** The map is not part of a saved moment. The fall of a god made the ground hum by writing to `m.mana`, and that world stopped replaying.
- **A province number can be `undefined`.** Writing to a typed array at `undefined` makes a hidden property that is lost when the world is copied, so two copies drift apart. A world without any land had a people with no home, and that is how it was found.

## What beats what, and gods that hold too much

- **Every authority has a nature**: six numbers, for hot or cold, wet or dry, swift or still, living or dead, orderly or wild, bright or dark. Two questions are answered from them and nothing else. Who beats whom, by twenty facts such as "frost stops water". And which two cannot live in one god, because they pull opposite ways. The weights of the facts were searched for so that no authority beats more than about five others above those that beat it (`npx tsx scripts/matchups.ts [seed]`).
- **Worlds made from nothing have their own.** An authority there is put together from two ends of two scales: "sleeping ice", "counted bones". Which way each fact runs is dealt from the seed, and the weights are set again so that nothing stands above the rest. Two in three of these worlds now have gods that rise.
- **It counts** in thefts, in wars of heaven and in the blow that ends a god.
- **A god can carry so much.** What weighs on it: how many people lean on it, faster than their number; unspent points; two authorities that want to be apart; more than two at all; and the fear of those who remember what it did. Above what its rank can carry, strain grows, with signs that people notice. At the end it comes apart into two, and a fifth of what it had falls to the ground, where something may wake later as a spirit.
- **Ways out**: put an authority down, make a lesser god of it, or let it out as a calamity on its own people. The last is the quickest. Each one is remembered for two generations, and while it is, the next costs more faith and helps less.
- **Does it pay to do that for ever?** `scripts/vents.ts` plays one god four ways from the same year. Over eight worlds: venting for ever holds no more than doing nothing, one calamity in real need and careful letting go both hold more.
- Before this one god could reach 58% of all souls and stay. Now the largest holds between 15% and 45%, and loses it again.

### Nothing should grow without a bound

The same shape is used wherever something could run away: what holds a thing up costs more than in proportion to its size, and what it does to stay up leaves a mark that makes the next time dearer. Realms have distance, rot and heirs. Towns have food, filth and water. Gods have strain. Souls are counted. When you add something that can grow, say in the same change what stops it.

### The simulation knows nobody

- `src/sim` imports nothing from outside itself, and is checked against a library with no browser in it (`tsconfig.sim.json`). All it asks of whatever it runs in is `structuredClone` and `atob`. `src/game` may read `src/sim`, and knows nothing of drawing or the page. ESLint refuses the rest.
- Found on the way: one type taken from `src/game`, and eight from drawing or the page into `src/game`. Shapes that both sides need are in `src/game/shapes.ts`.

### Found by throwing random powers at random worlds

- A world saved after its ground was pushed, and before it had come to rest, opened with the ground already at rest and nobody drowned. It now remembers what it rests on (`laid`).
- A world with no land at all, or with land that rose out of an empty sea, stopped in five places.

## Gods come from everything, not mostly from plants

**What.** `src/sim/divine/things.ts` is a table of 22 things that people live with and end up talking to: a mountain, one that smokes, a river, a warm spring, an old wood, the sea, fog, ice, a dune that sings, a hole in a hill, a stone that fell, bees, locusts, spiders, crows, snakes, wolves, herds, a whale, a crossroads, a bell, a furnace. Each says where it is found and what a god out of it would be a god of. Six more ideas are prayed to: the moon, rain, wind, the fire in the kitchen, justice, sleep. Four authorities are new: the moon, the wind, the hearth, all that crawls. Worlds made from nothing use their own creatures, not bees.

**Why.** The owner played a pantheon and met trees and plants. Counted over six worlds that was right: 35 of 75 gods had been a wood or a plant, and forests were an authority of two gods in three, because beasts, blights and herbs all brought one along.

**Now.** Over nine worlds no origin makes more than a fifth of the gods. What is prayed to already makes room for something else, so the second wood has a third of the chance of the first. Mean power and rank by origin lie close together, and none leads in all three runs.

**Also.** A world made from nothing could have no land animals left, and then nobody to be a people. The world failed to start. Something crawls out of the water now. Two more crashes in worlds where the last people had died are fixed. A test that plays the same path does not find these. The fuzz script with new seeds did.

## Souls, spirits, armies of many kinds, rebirth and going back

**What.** In worlds with a nature of their own, what can think leaves a soul when it dies. The books balance: everybody who ever had one is alive, waiting to be born, in a land that a god keeps for its dead, on the road, held, or eaten. On that rest four things.

- `souls/lands.ts`: each faith with a god that answered has a land of the dead, put together from what the god is a god of and what the faith cares about. When the god is gone the land comes apart and its dead stand on the roads.
- `souls/haunts.ts`: seven kinds of haunting, each from a kind of bad death, each with its own thing that lets it go, read off the world. The murdered can put on whoever has their chair.
- `souls/binders.ts`: people who put the dead to work, are hired in wars, hide a piece of themselves in a teaspoon three countries away, and end when somebody breaks it. Dark gods eat the dead that nobody guards.
- `spirits/`: rivers, woods, dead queens and what is left of gods wake, are kind or not, and sign contracts with rulers. A contract has a gift and a price, and the price is checked against the world each year. Nobody has to remember it.

`hosts.ts` makes an army out of what a realm really has: soldiers on foot, riders, gunners, mages, priests, the dead, spirits, half gods, machines. Some are good against some others.

Two laws are off until somebody switches them on. **Rebirth**: a ruler may remember being an earlier ruler, and asks for the old house back. Somebody you followed can be looked for in their next life, and dreams of pages from the last one, word for word. **Going back**: the page of a dead ruler gets a button that turns the world back to the first day of the reign, and the ruler knows how it ends.

**Why.** Asked for. One ledger, one table of kinds and one table of prices hold all of it, so more is a line of data.

**Learned.** The first ledger had a fixed number of souls taken from what the land could feed at the start. After six hundred years there were three times as many people as souls. Growth has to be part of the books: a new soul grows when nobody is waiting. Lines with one wording are noticed by the third time. Every spirit now does things that only its kind would do, and never the same thing twice in one life story.

## Steps to godhood

**What.** Heaven has an order now, all of it in tables under `src/sim/divine/`. `ranks.ts`: new god, settled god, high god, true god. Each step asks for people, years and authorities, gives strength against other gods, and can be lost. `field.ts`: whoever is prayed to enough to be half a god walks about. Half gods (heroes still alive, dead rulers, beasts, walking woods, machines, things from outside) go to war with the realm that holds their place, make its army stronger, fight each other, and are now and then brought down. `ideas.ts`: people pray to the sun, to thunder, to luck. Nothing hears them, and in the end a god is born out of the belief alone, with a hand in what they prayed about and none on the thing itself. `mortality.ts`: gods die when their river dries, when their wood is cut, or in a war they lose badly. Their bones are a metal, what they were god of lies loose until another god picks it up, and an echo of them may stand about in the evening, which can be prayed back into a god.

**Shown.** On the page of gods (rank, what the next step asks, what an idea could never touch, which army a half god is out with) and on the map, where half gods stand taller than anything else.

**Learned.** Importing the metals from the gods closed a circle of files and nothing loaded. Calls that go against the order of files belong in `hooks.ts`, and `hook` moved there from `land.ts`.

## What people say

**What.** Three things. `src/game/weave.ts` puts most town stories together from parts: something left behind that fits the place, whose it was (read off the event the story grew from), what it does that it should not, and the rule people keep about it. `src/game/voices.ts` lets people in every town talk about what is on their minds today: about thirty topics, each with a test that it is true there now, said with a temper, by somebody with a trade that exists, in the manner of their people. That manner (what they swear by, compare with, begin and end with) is made from the animals, plants and weather of their home and from their own language, so two peoples do not sound alike. `src/sim/tellings.ts` holds several ways of telling the events that happen most.

**Why.** "It feels too generic."

**Learned.** Count sentences with the names taken out before writing new ones (`scripts/repeats.ts`). A tenth of the whole chronicle was towns building granaries. The second granary of a people is no longer news; it is still on the page of the town. Writing more lines for rare events would not have helped at all.

## People outside the law

**What.** `src/sim/outlaws/`. A band begins where three things meet: something to take, somebody who needs it, and nobody watching. `lines.ts` holds the lines of business, one entry each (roads, sea, smuggling, forbidden goods, protection, false money, murder for hire, stolen magic, theft through machines): what makes it tempting in a place, what it pays, how much attention it draws, what people say when somebody begins. `index.ts` runs them: income taken out of the real trade routes and towns, growth, new lines, new towns along the routes, bribes, wars over streets, contracts from houses and crowns that really hate the victim, hunts, hangings, letters of marque, and once in a while a boss whose taxes become a government.

**Why.** Asked for as "not just the good things". A list of crimes in a town already existed, but nobody did them.

**Shown.** Every gang has a page (link tag `o`) with its boss, who can be followed like anybody else, a flag on the map, a list in the encyclopedia, and a part on the pages of towns and realms.

**Learned.** Bands are cheap and die with their founder, about six in ten. Forbidding a plant makes more gangs than hunger does, which was not planned. With no limit from the towns they live on, gangs grew to armies of 12,000: members are now bounded by the people of the streets they hold.

## Bloodlines

What changed: a new law, `bloodlines` (`src/sim/bloodline/`). A family can carry something from one ancestor: they killed an old beast and drank, were its friend, were born where the ground hums, or come from somebody who became a god. `gifts.ts` lists what can be inherited and which body of beast it fits. It thins with each generation, grows when two such families marry, and now and then a child has all of it. Heirs without a throne marry into one, are carried to one, or go up against the next beast. Weak houses sometimes make an ancestor up, and their page says that there is nothing in it.

Why: he asked for noble blood rooted in what happened in that world.

## Names on city maps of the real Earth

What changed: in "Our own past" the parts of a town were called Hill or Wolfoak, and schools Wolf school, because that mode has no made-up languages and the word lists fell through to English. Quarters there are now named by where they lie and what they are for, schools and baths by what they are, ships do not explain their names, mountains are not given invented ones, and coins are coins.

Learned: anything that asks a language for a word must decide what to do when the language is a real one. `isReal(w)` is the question.

## Masters and pupils

What changed: a new law, `learning` (`src/sim/learning/`). A craft now lives in people. `crafts.ts` lists nine crafts, what each needs and the secrets a master can find, made from the plants, beasts, metals and stone of the place. A master takes pupils, the pupils get most of it and add a little, and a line of masters can be followed back. Secrets are told or not. When the last who knew one dies it is lost, and when a people has no master left the craft fades until somebody starts again. Conquerors carry masters home. How well a people has a craft counts in war, health, trade, magic, art and new ideas, always against the average of the world, so it moves the balance between peoples and not the pace of the world.

No list of school types: `ways.ts` holds five questions (who teaches, where, by what means, what proves it, what it costs) with answers that depend on land, temper and tools. A people's way of teaching is one answer to each. What it is good at is added up from the answers. Some peoples send pupils on errands, and those now turn up hunting the great beasts by name of their master.

Pages: Masters and pupils in the encyclopedia, a page for each master with the line, and parts on the pages of peoples and towns.

Why: he said that knowledge was not handed from one generation to the next, and that ways of teaching should be made by the world.

Learned: measure an effect like this against the world's average. The first version compared with a fixed number, and quietly slowed every world by a tenth.

## Art

What changed: a new law, `art` (`src/sim/art/`). Towns with more than they eat make things to look at. `media.ts` lists what art can be made of and what each kind waits for, `manner.ts` lists how a people sees (line, body, space, colours out of the local ground and flowers), and `index.ts` picks a true subject: the ruler of that year, the god as that place carves it, a war that just ended, a beast, a plant, the town. Schools begin with a people, break apart over one thing the young are tired of, and spread along trade routes. Pieces are carried off when a city is taken, brought home, smashed where a faith forbids faces, melted when the treasury is empty, and worn away by time. The best remembered 260 are kept.

Drawing: `src/render/art/scene.ts` paints the subject the way the school sets things, `surface.ts` makes the same picture again in wool, small stones, glass, ink, sand, light or bronze. A new kind of art is one entry in `MEDIA` and, if its surface is new, one function in `SURFACES`. The encyclopedia has a page Art, and towns, peoples and rulers show their pieces. The best statues of a town stand in its squares in the angled view.

Why: he asked for art as a dimension of its own, grown from region and faith.

Learned: painting the scene first and the material second means every subject works on every surface without extra code. Not done for the Earth with real names, because it would invent artists.

## Metals from ore up

- **What.** A metal is a row of numbers (`src/sim/metals/elements.ts`): hard, tough, heavy, melting point, heat needed for the ore, rust, rarity, grain, wire, shine, mana, the divine. Earth has true values. Other worlds take what the encyclopedia already knew about their metals and roll the rest, plus some that are on no map and lie in seams under the mountains.
- `heatOf` says how hot furnaces get, from tools and fuel. `reach` says which ores a realm has, its own and those of trade partners. A people wins a metal once both fit.
- Smiths melt two things together. `blend` works out the alloy: parts of unlike size lock each other, which makes it harder, less tough, and easier to melt. So bronze and steel come out of the numbers, and other worlds find their own. It is kept only if it beats its parts at something.
- `uses.ts` weighs the numbers for blades, armour, tools, statues, coins, wire, charms and holy things. The best one a people can get is what it uses. Better arms than the world has on average are worth up to a quarter in the field.
- Stars fall now and then and leave one lump of a strange metal. Whoever holds that province holds all of it. `remains` is for what a dead god leaves.
- **Law** `metals`, with numbers for heat, curiosity, war and the sky.

## Houses made of what lies near, and cities at an angle

- **What.** Each town builds with a material (`src/sim/building/stuff.ts`): what lies near, what it can pay for, how long it lasts, how it burns. When houses wear out, burn or look poor, the town is built again, and may take another style.
- A style is a set of parts (`building/shapes.ts`): roof, door, tower, plan of the house, what is on the walls. The first style of a people comes from weather, material and faith. Styles follow trade and rule, two can mix into a third, somebody may invent a new one, and a style dies with its last town. All in `building/index.ts`, law `building`.
- In "Our own past" each people keeps the one style that its country gives it, and nothing is told about it.
- **The slanted view.** `render/city/tilt.ts` turns a place and a height into a place in the picture. `blocks.ts` has the bodies, `roofing.ts` turns parts of a style into roofs, doors and towers, `monuments.ts` has the great works, `solid.ts` sorts all of it from back to front. It is a switch in the city view, remembered between visits.
- Quarters keep the manner of their time when they are built of stone (`game/looks.ts`), so an old town shows its ages.
- **Pages.** "Ways to build" in the encyclopedia, "How they build" on peoples, "What it is built of" on towns.
- **To add** a material, a roof or a tower: one entry in a table, and for a new shape a case in `roofing.ts`.

## Plants, medicine and habits

- **What.** Every plant has parts (`src/sim/herbs/parts.ts`): root, bark, leaf, flower, fruit, seed, sap. Each part may feed, heal, numb, wake, show visions, poison, let mana through and so on. Procedural worlds roll it from the plant's seed, Earth plants have a true table. Peoples try what grows near them, lend it along trade routes, and mix two things into a third (`herbs/index.ts`). Mixtures get stronger with the crafts a people has: steeped, distilled, boiled to powder, built in a glass.
- Parts with a hook become habits of whole realms (`herbs/habits.ts`). A habit costs steadiness. Rulers forbid it, a hidden market grows, a seller may fight for the right to sell, and a later ruler may allow and tax it.
- Priests who work with visions make a plant holy. A holy or old plant can be prayed to, wake and rise like any other cult (`divine/cult.ts`, was `plant`).
- Sicknesses have a true way of spreading (`ills/kinds.ts`): water, air, touch, bites, food, and in magic worlds crystal dust and spores. Peoples answer with practices, many of them useless. The useful ones are kept because the dead are fewer. Counting and lenses find the cause.
- **Pages.** Plant page, "What grows here" on the land, "Medicine" in the encyclopedia, habits on realms, holy plants on faiths.
- **Left out on purpose.** Habits are off in "Our own past", because nothing may be made up about real peoples.
- **Learned.** `hooks` lived in `realm.ts` and broke when a new import closed a circle. It has its own file now (`src/sim/hooks.ts`) that imports nothing that runs.

## Nothing from nothing, food that spoils, bread for armies, wars over goods, 30 December

- `src/sim/energy/web.ts`, law "Who eats whom": light and water make plants, plants feed grazers, grazers feed hunters, about a tenth at each step. People hunt, plough and clear. Those who do not farm go hungry when they have emptied their country.
- `src/sim/energy/power.ts`, law "Nothing from nothing": every province needs warmth and work. Woods come first and grow back slowly. Coal and oil are counted cart by cart and end. A realm that lacks fire buys it, or goes dark and poor. The smoke stays in the air and warms the world. The encyclopedia has a page with where the power came from through history.
- `src/sim/food/keeping.ts`, law "Food that spoils": a load rots by weather and by days on the road. Nine ways to keep food, found where the land suggests them and carried along the roads. How large a town can be follows from it.
- `src/sim/food/lines.ts`, law "Bread for armies": soldiers eat what they stand on and what reaches them. Riders burn wagons. A hungry army loses a war without a battle. The lines are drawn on the map while a war is on.
- `src/sim/food/scramble.ts`, law "Wars over goods": what is dear at home and lies in the ground of somebody else, next door or over the sea.
- Balance on seeds 4, 5 and 6: wood gives way to coal, coal to oil, oil to atoms, as it should. About one war in forty is over a good. Cities hold 300 thousand by 1500 on a slow world and over a million on a quick one.
- Learned: hungry armies are so common that telling each would drown the chronicle. Now a war tells it once, and only large ones reach the main list.

## Every law on one page, 30 December

- `src/sim/rules/list.ts` is the table of all laws. A law is a system that runs once a year. Each entry has a name, a sentence, a group, and numbers of its own if it has any. `src/sim/step.ts` is now a list of parts, and a part with a name is a law of that table.
- Every law has a switch, except the few that the world cannot do without, and a slider for its chances. While a law runs, `chance()` in `rng.ts` multiplies rare odds by that slider, so no law needed changes for it. Odds above 0.4 are left alone, because those are coins that have to land somewhere.
- To add a law: one entry in the table, one line in `step.ts`. Read its numbers with `num(w, 'key.name')`. The page builds itself.
- Changes are deeds, so they rewind and travel in links. "New world with these laws" puts them in the settings of the world (`cfg.rules`), which is also how a preset can bring its own laws.
- In the games the page can be read but not touched, until the player allows cheats for that game. Then it brings no deeds and no records.
- Checked: twelve worlds with 15 laws switched and 15 sliders thrown at random, no crash and no broken province.
- Learned: the class names `.law` and `.rules` were taken by other sheets. A new page should have a name of its own around everything.

## Stories in this history, 30 December

- A "Stories" button. It lists up to fourteen dramas that the history holds, best first, and opens each as an outline: who is in it, its turns with their years, the lines of the chronicle that belong to each turn, the question it turns on, and whose eyes to tell it through. The outline can be saved as text.
- Nine shapes: a return, a fall, a court of knives, two enemies, a belief, a place, a small country, a people without a country, and one life that the player followed.
- Code in `src/game/dramas/`. `kinds.ts` holds FINDERS. A finder looks for one shape in the records of the world and says how strong it is. A new kind of story is one more entry. Nothing in the simulation knows about stories.
- Every kind gets a turn before any kind gets a second, and no realm is the subject of two.

## Follow a life, 30 December

- A "Lives" button beside the others, and one on the page of every town. Pick a place, a calling and whether to begin at birth. The person gets a family, friends, a rival, a pupil, a wish and a secret, and the page tells their life season by season until the last page. Any way to play has it.
- Code in `src/sim/lives/`. `laws.ts` is the list of what can happen to a person, with its chance and what follows. `callings.ts` is what people do all day. `kinds.ts` has wishes and secrets. To add to any of them, add an entry.
- A life reads the world and never writes to it. It has its own stream of chance, so history is the same with or without it. A test holds this.
- What happens around the person is real: wars of their realm, fights and sickness within reach, bad harvests, new rulers, new tools, and lines of the chronicle from nearby.
- Now and then there is a choice. Time stops, and the player can whisper an answer or let the person decide by their own nature. Starting a life and answering are deeds in the save, so links and rewinding work.
- Learned: hunger measured as people against food was always on, because the land is always nearly full. It is measured against what the same land usually gives.
- Learned: a line that comes twice kills the spell. Every everyday line is told once in a life, and a quiet year is left blank.

## Our own past, 30 December

- A new kind of world on the title page: the real Earth with real peoples, realms, cities and faiths in their homelands. "The real Earth" with invented names stays as it was.
- Code in `src/sim/real/`. Four tables (`peoples.ts`, `realms.ts`, `cities.ts`, `faiths.ts`) and two files of rules (`index.ts`, `belief.ts`). It is on when `cfg.real` is set, the shape is `earth` and there is no other nature. To add a name, add a line.
- Nothing is scripted. A new city takes the name of the nearest unused real one of about its age. A new realm takes the nearest fitting name for its age and its people. A people that splits becomes a real cousin, or settlers of the land they went to.
- History leans to what happened by causes: farming starts where it truly did, four valleys begin with bronze, and a realm that was great in truth reaches a little further while its age lasts. The dial `lean` sets how much.
- Faiths begin near their true homes, once people there can write and the faiths they grew from exist. All have the same numbers except `outreach`, which says how far each was carried to strangers. The game shows a short true description and says nothing else. `fair` in `belief.ts` drops any event line that would make something up about them.
- Learned: with peoples of the first age only, Europe stayed empty of names for 1,500 years, because every tongue there comes from one family. All peoples of the first two ages now stand there from the start.
- Learned: small faiths fade in 100 years by the usual law. One with books does not, so theirs has a floor.
- Not done: the years are counted from the first fields, not as BC and AD, because the world does not keep step with our calendar.

## Blood

What: `src/sim/blood/`. Every people carries inborn traits, each in some share of its families. `genes.ts` is the table: what a trait is, where it pays and what it gives. The land picks among them, mixed provinces blend them, small peoples lose them to luck, daughters inherit them. Poisoned ground and mana add traits that exist nowhere else. Where the ground stays bad, those born there are counted as a people of their own.

People are treated by how they were born. A new subject in the books of law says how: the same as anybody, less, or outside the walls. Harsh laws make anger, and a people that has enough of it leaves and founds a country. Peoples of two different kinds are looked down on far more often than children of neighbours. With written life, parents choose.

Seen on the page of a people, under In their blood.

Learned: selection is much faster than it feels. At first every people had every good trait by year 300. A trait has to cost something where it does not help.

## Machines that think

What: `src/sim/machines/`. A realm that can, builds one for a job it needs done. `kinds.ts` holds the jobs, the wants and what each want leads to, as tables. A machine is handed more every year because it is useful. It gets sore if it is owned and proud. People trust it less for every job it takes. From those numbers it may ask for its freedom, be made a person, take the throne in four minutes, move out with a piece of the country, put out the lights or leave. People may come with hammers. Machines befriend or fight each other, and their realms feel it. People may pray to the one they trust most, and some let it into their heads and become a people.

It listens to the law: where the book says that thinking machines are persons, they are. In worlds with mana, stone that walks may wake up too.

Learned: a state with no way out swallows every story. Once made a person, every machine stayed content for ever, until trust was made to settle at a level that a people's own habits set.

## After the last war

What: `src/sim/after/`. `poison.ts` is ground that kills slowly (`w.taint`). It comes from great weapons, the last war and broken power stations, drifts downwind, washes down rivers, ruins harvests and halves in about seventy years. `shelters.ts` is doors in the ground: realms with a neighbour to be afraid of dig them, people shut themselves in when the sky closes, and later a door opens or does not. After sixty years inside, those who come out are a people of their own, with a speech of their own and everything their grandparents knew. `ashes.ts` starts a world in the ruins of an older one, with the dial `ashes` in the builder and a way to play called After the end.

Seen on the map as a sickly bloom, doors in small hills, and the ruins of towns older than the first year.

Learned: digging up ruins already taught lost skills, so an older world needed no new rule for that, only ruins that had known more.

## Kinds of magic

What: `src/sim/magic/`. A kind of magic is an answer to four questions: where the power comes from, how it is held, what it does and what it takes. `parts.ts` holds the answers as tables, so a new source or price is one entry. A gifted people that can feel the mana finds a kind that suits its country: crystals in the rock, long winters, hunger, war, sickness. It practises, builds something with it, teaches neighbours who pay, mixes two kinds into a third, sees a jealous faith forbid it, and now and then loses hold of it. What it gains and loses is worked out from the tables: battle, walls, harvest, health, calm, trade, learning, and ships in the air long before engines.

Seen in the encyclopedia under Magic, each with the sign its students draw, and on the pages of peoples and realms.

Learned: magic with only gains spreads until everyone has all of it. The price is what makes a people choose.

## Bands, towns, forts and ways of war (Dec 30)

**What.** Ten laws, each its own file.
- `bands.ts`: before realms, small bands walk after food, become camps, clans and villages, and are shown on the map.
- `town/supply.ts`: bread, water and fuel come from the country round a town, as far as carts, boats or trains reach. The scarcest one decides how large it may grow. Rivers and wells also decide how many people a province holds.
- `town/buildings.ts`: 45 kinds of building, one entry each. A town builds what its own troubles ask for: a lighthouse where ships are lost, drains where fever comes up. Schools and libraries make ideas and keep them when a land empties.
- `town/crime.ts`: thefts, swindles, worse things, riots and marches, out of hunger, crowding and the watch.
- `forts.ts`: passes, fords, necks of land and straits are found from the shape of the map. Realms fortify them and borders they fear. Armies must take a fort first. Enough forts in a row become a long wall.
- `tactics.ts`: 24 ways to fight, each good on some ground and beaten by some others. Found by trying, copied after defeats, taught at schools of war. On Earth they have plain names, elsewhere the name of whoever thought of it.
- `raids.ts`: small fights between neighbours at peace.
- `banners.ts`: a realm takes a banner when it needs one. Some never do, and have a plain shield.
- `unity.ts`: rulers who allow one faith or one people, those who leave, and two peoples who walk out together.
- `sprawl.ts`: great cities that touch become one, with a name of its own.

`game/sites.ts` lists places on the map that are not towns. A new kind is one entry there and one picture in `render/sites.ts`.

**Why.** Towns had a size and nothing that explained it, and wars were numbers.

**Learned.** Choosing the most wanted building needs a wide spread of wants, or every town builds the same ten things.

## Gods born in the world's own past (Dec 30)

**What.** Worlds no longer begin with gods. People pray to things first: a beast they fear, a ruler they miss, a mountain, a wood, a ruin, a calamity, later a machine. A cult grows with real belief and real deeds, one step at a time, and where gods are real the strongest become gods. Each god has authorities from what it was (`src/sim/divine/authority.ts`, one line each), and miracles that suit them cost less. Gods steal authorities, win them in wars, and unmake each other. A thief can answer prayers with a dead god's face until somebody notices.

Two new ways to play: **Among the gods**, where the player is born in any year as one of the things people pray to, with its story, and pays divine points, and **Pantheon sandbox**, where the player stands above it all. A dial, "How much gods matter", turns this on in any world. Worlds with mana have it by default.

Also: rulers ask priests before a war and get an answer that is true whoever wins (`divine/omens.ts`). Realms retell their old wars, and the numbers grow faster where nobody wrote them down (`game/believed.ts`). Faiths have a sign, figures made from local stone, wood and animals, and a book of what they really teach (`game/sacred.ts`).

**Why.** Gods with no past were the one thing in the world that came from nowhere.

**Learned.** Eight gods at war all the time drown the chronicle, so truces are long now and the blows of other gods are small news. A cell may have no people of its own, so ask `peopleAt` and not `w.cul`. Deeds carry an optional `g`, the god who did them, so that several players could steer one world later.

## Every people of fantasy, and how each people lives

- Two new kinds of world on the title page. **Fantasy** draws six to eleven kinds out of 38 (elves, orcs, dwarves, vampires, merfolk, giants, trolls, centaurs, fauns, golems, shades, moon wolves and more), gives each a home country and a twist, and lets them live with each other. **Creatures only** has hives, herds, slow stones and forests with one mind.
- A kind is one entry of data in `src/sim/fantasy.ts` or `src/sim/morekinds.ts`: numbers the laws read, words the chronicle reads, a look the pictures read. Nothing else names it.
- `src/sim/peoples.ts` holds what passes between kinds. Wars leave grudges, and long lives keep them longer. Rulers who dislike those they rule send settlers. Children of two kinds become a kind. A people alone in a harsh country for long enough becomes another one. A clever beast may keep a fire. A kind can die out, humans too, and the record says of what.
- Blood drinkers live on their neighbours: they do well where others are many, take a few each year, and some of those who fall to them get up on their side.
- `src/game/ways/` works out how a people lives from the country it lives in: cloth from what grows or grazes there, the cut from the heat and the wet, dye from plants or mines, houses from the nearest material and the weather, dishes from local plants and beasts, the fuel and what their faith forbids. The page of a people and of a realm shows a man and a woman at home, drawn by `src/render/figure.ts` and `household.ts`.
- Learned: judge clothes and houses side by side for a dozen peoples at once. One people alone always looks fine. Twelve showed that everyone wore cotton, because a plant that grew in one corner counted as much as one that grew everywhere.

## A round world, or a flat one

- The east and west edges of the map are now the same meridian. Ships, roads, wars, plagues, winds, currents, rivers and names cross the seam. `src/sim/around.ts` holds the few functions that know about it: use `apart`, `eastOf`, `shorter`, `column` and `unrolled`, and never subtract two `m.sx` by hand.
- Noise is closed round the world with `closed`, which fades the end of a field into its beginning. The shader does the same with whole spots (`land` in `gl.ts`).
- The view pans round for ever. Everything drawn on the map is drawn once for each side of the seam in view (`turns` in `loop.ts`), so a drawing need not know about it, except that lines must be unrolled.
- A world can also be flat, with an edge the sea falls over. It is a setting (Shape), and in worlds with magic or worlds made from nothing it sometimes happens by itself.
- Learned: drawing twice with a shifted camera is far simpler than teaching thirty drawings to wrap.

## Buried things, learning from the enemy, late transport

- `src/sim/seams.ts`: under some provinces lies a seam that nobody can see. It waits for science, then electricity, then machines that look from above. Coal, oil, uranium and rare earths count for nothing until a craft needs them. Seams run out, faster under engines, and the land can be angry about it. On the Earth map buried things lie where they really do. `w.res` is what the ground is known to hold now, `m.res` only what showed at the start.
- `src/sim/capture.ts`: when a war ends, each side may understand one thing the other used against it. The beaten side has the better reason to try.
- Atoms need uranium and thinking machines need rare earths, so late wars have something to be about.
- A Riches map, which also works in the past.
- Goods travel by floating barge and wing ship in the last ages, and old engines are handed down, so carts and steamships leave the map when the world has moved on.

## Winds, currents, climate and plain maps

- `src/sim/airs.ts` works out winds from belts of rising and sinking air, then the great wheels of the sea from the twist of the wind, friction and the turning world. It is the simplest model that squeezes currents against western shores. On the Earth map it gives the Kuroshio, the Humboldt, the Benguela and the Agulhas without being told about them. Water carries warmth, wind carries rain, and in made worlds both shape the biomes.
- Sails follow wind and current (`headway`), so sea lanes bend. Steam goes straight.
- `src/sim/koppen.ts` gives every province its warmest and coldest month, its rain, when the rain falls and its Köppen class. `npx tsx scripts/climate.ts` compares 22 places on Earth with the class they really have: 14 agree and the rest are neighbours. For made worlds it prints how common each class is.
- Two new maps: Climate and Winds. A Climate section on the page of every province.
- Maps that show one thing are now plain sheets with no ground shining through (`isFlat` in `src/render/paint.ts`). World, Land, Night, Heights and Winds keep the ground.
- Trees grow by rain, rivers, warmth and height, with real clearings, and not everywhere that the biome has a name with wood in it.
- Learned: the bold currents must be measured against the quick few percent of the sea and not against the single quickest place, or every ocean looks still.

## Rivers that look like rivers, empires that end

- The owner said the rivers looked like worms. Three reasons: they followed the grid of provinces, their bends were random at each province, and white dashes crawled along them. The course is now eased, and all bends come from one gentle push that belongs to the ground, so streams still meet (`src/render/rivers.ts`). Nothing crawls: light catches the water here and there and fades. Big rivers have green banks.
- Waves at sea were little birds that flapped. They are now thin crests that brighten and fade in place.
- One court can only mind so many provinces (`HOLD` in `src/sim/realm.ts`), and neighbours dread a giant (`dread` in `src/sim/war.ts`). Largest empire in 4,000 years: 27 to 38 percent of the land in three worlds, before it was 54 to 89.

## Great beasts have minds

- Each great beast is born with hunger, greed, pride, kindness, wits, sloth and anger (`src/sim/beastmind.ts`). Every few years it weighs five ways of living: alone, raiding, paid tribute, guarding a people, asleep. Nothing says which kind of beast is good or bad. The same kind guards one valley and empties the next.
- Being hunted makes it angry and less kind. Peace and good talk do the opposite.
- A ruler answers a demand by what sort of ruler they are, and each new ruler looks at the bargain again. A person sent up to be eaten may come back down as its friend.
- Rulers march on it, unknown people go alone, and some go only to talk. Everyone who went is remembered with their name and how it ended.
- Two proud beasts near each other may fight to the death. A beast leaves when the ploughs come too near.
- Beasts of the sea settle on busy sea lanes, sink ships and make crews take another way.
- A page for each beast (`src/ui/BeastPage.tsx`), opened from its mark on the map, from the chronicle and from the encyclopedia.
- Learned: the first version told the same deed forty times. A deed that repeats is now one line with a count.

## The past can be opened
- Every event opens on a page of its own (`ui/Event.tsx`): where it was, who was in it and how great they were then, what led to it and what followed. Nothing new is stored. It is read back from the chronicle and the recorded map by shared names and nearness.
- Every ruler has a page, dead ones too (`ui/RulerPage.tsx`). A reign now remembers the person: traits, birth, wars won and lost, deeds.
- Ruins can be pressed. The page of a realm lists its great cities. The chronicle scrolls back to the beginning.
- New kinds of page are a line in `PAGES` in `ui/extra.tsx`.

## Worlds that keep
- Every world played is kept in the browser and listed on the title page with a picture of how it was left. It opens at once, with the whole past, because the state itself is kept and not just the seed. Several can be followed side by side.
- `src/shelf.ts` is the shelf (IndexedDB, since local storage holds about 5 MB and a world can take 100). The simulation writes its half (`sleep` and `wake` in `sim.worker.ts`), the page its half (`ui/worlds.ts`). They carry the same year, or the history is worked out again from the seed and the deeds.
- Centuries that are safely written are let go from memory, so long histories take less of it.
- A world can be saved to a file and brought back, on any machine, with everything the player did (`game/bundle.ts`: JSON, zipped).
- When `World` gains a field, a world kept before wakes with that field as in a new world.

## One map, one question
- A new first map, **World**, shows everything at once: armies, carts, ships, herds, ruins. Realms is now a plain political map.
- Every other map shows its answer and the great cities only (`ui/map/busy.ts` says which maps are full). Trade keeps its roads, sea lanes and travellers.

## Land that looks like land
- **Mountains stand in chains.** The old height map lifted most of a continent into one plateau, cut flat at the top. Now mountain building is kept apart from the slow swell of a continent, and each is scaled on its own. Plains are low, ranges are narrow and high.
- **Ridges and gullies** are worked out in the shader by laying grooves of water down the slope, five sizes deep, with light from one side and long shade behind high ground (`RELIEF` in `render/gl.ts`). The setting "Fine mountains" does it for every pixel. Without it the land is drawn once and kept.
- **Rivers** (`render/rivers.ts`) wind, widen with each stream that joins, and always end in another river or the sea. A side stream ends on the very point the main river passes through, so they cannot miss.
- **Rivers and rough ground guard borders.** `bank` in `terrain.ts` makes it harder to take land across a wide river, and claims go round mountains more than before.
- **Bare land.** Peoples, languages and faiths fade where few live.
- **Latitude and longitude** are a switch under settings, and the page of a place says where it lies.
- Animals, fish and birds are about half the size. Trees are smaller, more of them, and stand in groves.
- Learned: noise on a blocky height map only makes noisy blocks. Look at the raw heights first.

## An economy that begins with giving
`src/sim/economy/` divides the land into market regions. Each has goods it can make and goods it needs (`goods.ts`, `market.ts`), prices follow from what is missing, and trade moves the difference. Where swapping fails too often, people settle on whatever keeps, divides and is trusted there (`money.ts`): shells, salt, glass beads, crystals. Coins (`mint.ts`) come when someone has soldiers to pay, and get thinner when there is a war to pay for. Paper and numbers follow. What a realm is owed (`dues.ts`), as gifts, labour, a horseman for a farm, or coin, follows from how much money there is about. It feeds back into income, armies, towns and tempers through four numbers close to 1. The economy has dice of its own, so a mint never changes the weather. `src/ui/Coin.tsx` draws each money from its shape, metal, ruler and thinness. Map layers that need an answer from the simulation go through `src/ui/overlays.ts`. Read a world's money with `scripts/moneys.ts`.

## A world builder, and the real Earth
Every setting of a world is one line in `src/sim/make.ts` (range and usual value) and one in `src/ui/builder/groups.ts` (words). `planet.ts` turns settings into causes: a heavy planet has low mountains and tired walkers, thin air empties the high valleys, no shield lets the sun burn the wires. An untouched world is bit for bit the old one. The builder shows the land again after each change, says what the settings will mean, has ready-made worlds, a random one, a sheet to draw the coast on, and keeps the player's own settings in the browser. Links carry the settings. The real Earth (`earth.ts`, data made by `scripts/earth.py`) has true coasts, mountains, rivers, climate and ores, and other people. It loads only when asked for. `scripts/extremes.ts` takes every setting to both ends.

## Forms of rule and books of law
A government is five answers: who decides, how they get there, how the provinces hang together, who owns land and workshops, how much is planned (`src/sim/axes.ts`, names in `forms.ts`). Reforms (`rule.ts`) happen when causes read off the realm pile up (`causes.ts`), or because someone wrote a book that was read across the border (`ideas.ts`). Laws (`subjects.ts` for the usual 65, `oddlaws.ts` for generated ones, `statutes.ts` for how they are made) have a reason, a year, an author and a punishment. Conquered land keeps its old book for a while, so a crime in one province is none in the next. Read it with `scripts/law.ts <seed> <years> [magic|wild]`. Learned: without a rest after each change a rich republic swung between two forms every ten years, so a new form now gets 28 years.

## Fixes from a long playtest
Another agent played nine games and wrote a report. What was fixed: a new world closes any open book, so the choice of a people is never hidden; the Powers panel has a button that leads to it. Fast time eases to the usual speed for twelve years when a prayer, an offer or a plot arrives (a setting, on by default), then resumes. Finished games are no longer offered under Continue. The Oracle asks a little less from the fourth chapter on, drops stale numbers from spoken prophecies, offers peace only to realms at war, and offers hatred only to the side that is larger. A god's income is known from its first year. Two faiths join only once while their child lives. Voyages last weeks, not years. The row of maps fades at the edge on phones. Left alone: repeated chronicle lines, which the laws, courts and money now being merged should vary by giving them more true things to say.

## The map draws even when WebGL does not

**What happened.** On the owner's Android phone the game said WebGL 2 was turned off, while a WebGL test page worked in the same browser, and the map had worked that morning. We could not reproduce it here. The likely cause: Chrome and its relatives stop giving WebGL to a site after the graphics card has reset under it, and our land shader asked a phone for a great deal in one piece of work (a picture of 2464 by 1540 points drawn once, and the finest shader on the whole screen whenever the map came to rest).

**What changed.**

- `render/landview.ts` picks who draws the land and changes over without stopping the game. If WebGL is refused it asks again a few times, first with plainer wishes. If the card resets twice, that is remembered and the next visit starts without it.
- `render/soft.ts` paints the same map without the graphics card. It is softer up close and works in any browser. It can also be chosen in Settings.
- Phones get lighter work: the land is drawn once at 9 points a province instead of 14, in 24 strips handed over one by one, and the finest shader is used only in the rich look.

**Learned.** A feature that needs the graphics card needs a way to live without it. Test with `getContext` returning null and with `WEBGL_lose_context`.

## Every country has more than one name

**What.** A country has the name it gives itself, a full style in its own tongue, former names with years, and names that others use for it. The page of a realm says "Also known as", then who says each name, what it means and why. Cities and peoples have a smaller form of the same. `scripts/names.ts <seed> <years> <nature>` prints it all for reading.

**How.** `sim/naming.ts` gives every tongue habits: where the word for land stands (grown onto the end or the front, or apart), an article or none, whether the describing word comes first, and what it likes to name foreigners after. A first tongue picks them once from its seed, a daughter keeps them and changes one now and then. `bend` says a foreign name with the sounds the borrowing tongue has: every consonant has a place in the mouth, and the nearest one is taken.
`sim/names.ts` lets each people name a country in the year they first have to talk about it, after what is true then: who rules it, a river at its capital, its first ruler, its direction, goods they lack, a war they remember, the realm that stood there before, its own name bent or translated. When three peoples have a name for a country and one people carries most of the world's trade, the letters settle on that people's word (`agreed`). It changes when the trade moves.

**Outside Earth** realms also take their own names by these habits, a revolution may take the old name down, and a realm called "land of liars" may ask its neighbour to stop. On Earth nothing is announced and nothing else changes, because old links must replay bit for bit: names use hashes, never the world's luck.

**Learned.** The first version let every people bend the country's own name, because it is always possible. Two thirds of all names were the same sound in ten mouths. Weighing it down made the list worth reading. Trade is held by one people for centuries in some worlds and changes hands every 200 years in others.

## Cities that are not on the ground

**What.** In worlds with magic a rich realm can raise a city over a strong line of mana. It drifts, looks down on sieges, sinks when the mana or the money fails, and may cut its ropes and rule itself. People who dig, or who are tired of being raided, go under the ground, find metal, wake what sleeps there, and may shut the doors and come out centuries later speaking a tongue of their own. Where there is no mana, towns climb into tall trees, ride on the backs of great calm beasts, cut halls into ice and, late, stand on the sea floor. Earth has none of it, and Earth worlds replay bit for bit as before.

**Where.** `sim/heights.ts` (all numbers in `HEIGHTS`), `render/highview.ts` for the picture on the city's page, `render/highmap.ts` for the sign on the map, `game/heights.ts` for what the page says. Read a world's with `scripts/heights.ts <seed> <years> <nature>`.

**Left.** The view from above still draws such a city as if it stood on the ground.

## Time controls and settings

**What.** The timeline stretches around the cursor as in a video editor, pans, takes a pinch, and shows signs of great events when zoomed in. Any speed from a year in ten seconds to a thousand a second, by slider, box or list, beside the four buttons. Settings have a panel of their own, reached from the menu, the bars and the title page: looks, switches by group, movement, text size, volume, and a way to put everything back and undo that.

**Why.** The owner asked for all three. Reading an age closely needs both a slower clock and a closer look.

**Learned.**

- The worker showed a frame only when 70 ms had passed since the last. Pressing Play sends one at once, so the first year at a slow speed stayed hidden until the second. It now remembers that it owes a frame.
- Every change of speed gave a free year (`credit = 1`). Dragging a slider would have spent dozens. Only starting from a stop does now.
- A frame sent just before Play said "stopped", and the page believed it, so the button said Play while time ran. Requests to run are numbered now, and frames say which one they answer.
- The title page runs at 6 years a second and used to leave that as the speed of the first Play. A new world now takes the kept speed, 8 at first.
- Army banners fade when no news comes for 1.6 seconds. Slower than that they wait as they do when paused.

**Left.** Real touch, a real touchpad and sound could not be tried here. Text size does not reach the names on the map. The looks Normal and Rich differ only once other effects have switches.

## Code a person can read
The owner looked at the code and could not follow it: lines of a thousand characters and up. Prettier and ESLint now lay out every file, one statement and one declaration a line, and a hook does the same after each edit. ESLint also refuses the maths that differs between browsers inside `src/sim`. Typescript 7 is kept for checking, and typescript 6 is installed beside it because the ESLint parser still needs it. Proved harmless with `scripts/hash.ts`, which fingerprints worlds: earth, magic and wild, two seeds each, 400 years, the same before and after. One unused random draw in `terrain.ts` had to stay, because removing it would have redrawn every old map. Short names inside functions remain and should be renamed by whoever works there next.

## Room for many hands
The owner asked for a great deal at once, to be built by many agents side by side. `App.tsx` held the title page, menu, powers, books and bars in one file with lines of two thousand characters, so any two changes would clash. It is now six files. New systems plug in through lists with one line each: answers to panels (`game/answers.ts`), page sections and encyclopedia tabs (`ui/extra.tsx`), map drawings and pressable things (`ui/layers.ts`), yearly rules (`sim/step.ts`, one per line) and effect switches (`ui/settings.ts`). The menu has a first version of Graphics and movement, kept in local storage. Nothing in the simulation changed. The rules for helpers are in [helpers.md](helpers.md).

## Old roads, and a fight for the sky
**Old roads.** Trade between two towns that know paving leaves a road (`w.roads`). It lasts 600 years after the last cart, drawn as pale broken paving, and two towns with an old road between them are three times as likely to trade again. The land page says who built it and how long it has been idle. At most 170 are kept.
**Orbit.** Realms with cities in orbit add to them while they are rich and trusted (`orbit` in `late.ts`). Each is worth 5% to the army, so whoever has most is feared by the others up there. When two orbital powers are at war there is a small yearly chance that the fighting goes up: every station is lost, whoever owned it, and the wreckage stops arks for 45 to 270 years. In four worlds read to year 2800 it happened zero to three times each. The last war also clears the sky.

## Fear changes crowns
Smite and Split the crown won nothing in Pantheon (0.00 points of worship per point of power). Now a god who strikes a ruler or splits a realm frightens whoever comes next: people near the new throne hear the name, and if at least 3% of the realm already prays there the new ruler may take up the faith (`dread` in `powers.ts`). Smite is worth 0.22 and splitting 0.06. Outside Pantheon nothing changes. Still poor: hatred and madness, which are for spoiling, not winning.
Also read four chronicles: islands with magic, an invented pangaea, an inland sea and Earth with all switches off. "No one alive has met a farmer" was said the year grown food was invented. Realms under 25 years old no longer make headlines when they fall, and a second league against the same realm within 150 years is not a headline. Killing a monster has six tellings.

## Clever gods stop repeating themselves
Bred minds were trained again for 125 generations under the new rules. On 24 unseen worlds they took 59 to 62% of worship against plain gods, the same as the ones already in the game, so those stay. This way of thinking has reached its ceiling. What was wrong was not strength but dullness: a bred harvest god turned hearts 89 times in 113. Raising the price of repeats changed nothing. Now a bred god never works the same miracle three times running. Turn hearts fell from 79% to 65% of a harvest god's work, and the gods got a little stronger, 60 to 66%. Strength is not the same as a good opponent, so watch what they do as well as who wins.

## Music that belongs to the world
Every world played the same eight chords, round and round every 42 seconds. Chords now come from the seed and the name of the current age, and the largest realm has a short tune of its own that plays about twice a minute, so a change at the top can be heard. A limiter keeps the last war from clipping. Measured by recording the game in Chrome for 30 seconds: typical level -25 dB, peak -10 dB. Still nobody has listened to it.

## Worlds beyond live on
Reading a wild world from 1700 to 2900: once arks landed nothing followed. Three worlds were called Ghody and ten doors opened on the same man asking the price of cheese. Now each world has its own name, a kind (garden, ocean, dust, ice) that sets how many it feeds, and real numbers that grow. Such a world can stop taking orders, take in people from crowded cities, send plans through its door, and shut the door when there are ten wars here. A last war closes every door, since no one here can run one. If a world out there has close to a million people, its descendants may land within 400 years and bring back the books, once per last war. All in `beyond` in `late.ts`. The encyclopedia has a page, Other worlds, drawn by `src/render/beyond.ts`: the kind is real, coasts come from a hash, and night lights follow the population.

## Daily goals set again
Many law changes had moved the daily challenge. Over 12 worlds a simple helper never broke the world into 62 realms and rarely made one realm rule 12%. Goals are now 10%, 4% for the underdog, a city of 900,000 and 50 realms. The helper manages each in a third to a half of worlds, and the world does it alone in at most a quarter. Island worlds never get the 50 realms goal. After any law change that moves realm sizes, run `scripts/trial.ts`.

## The torch passes on
Reading a magic world's chronicle showed one people being first to nearly every invention from year 366 to 1779. Eight worlds agreed: the leader made 50 to 98% of world firsts, because every library and university multiplied the lead. New law in `still.ts`: each world first tires a people a little (`weary`), fading over 260 years, because the last triumph has guests who do not want the next one. The lead now changes 7 to 34 times in 2000 years and the pace of discovery is the same. Some worlds still have one great inventor, which is fine. When a run of five or more ends, the chronicle says how long it lasted (`w.torch`). The switch that turns off standing still turns this off too.
A people's page says how many ideas they had first.
Also: names ending in s take "ian" (Reskeonisian, not Reskeonisish), new empires are headlines only when they are the largest realm or the first empire, and inventions are told four ways.

## Reading one chronicle to the end
Read seed 77 from year 0 to 2200, main events only. Three faults.
- "It was older than most of the gods in it" was said of any realm past 250 years, whether true or not. It now checks the founding years of the living faiths. Lines about carted records and shiny coins check that the realm could write or strike coins.
- Dead fields were 17 of 130 headlines, and new realms were blamed for land that failed before they existed. Only fields that died in the last 60 years count now, and only for a realm at least 60 years old.
- "Lost its last land" now names who took it. Faiths have nine ways to begin instead of five.
Lesson: a line with a claim in it needs a condition next to it.

## A plague tests a faith
Plague used to win a god nothing: 0.00 points of worship per point of power, over 12 worlds. Disasters never touched belief at all. Now where a second faith already lives among the sick, some of the living move to it, and a city changes its mind at most once per sickness. This holds in every mode. The law alone is even handed, so it nets out near zero, and pushing it harder (0.12, 0.35) did not help. What helped was that a plague a god sends also carries that god's name, so fear sows and doubt reaps. It is now worth about 0.10, a little under turning hearts. Heal gains a purpose: it stops the leaving.
Still poor value: smite, schism, hatred, discord, inspire. They are tools for a moment, not for worship.
First try let cities swap faith every year of a plague. Read the lines, not only the numbers.

## The daily challenge opens where it happens
On a phone the map used to open on the largest realm, whatever the challenge was about. It now opens on the city or realm being judged (`scene` in `src/ui/Trial.tsx`).

## More ways to say it
Counted the most repeated chronicle lines over three worlds and 6,600 years. Revolts, renamed cities, peoples on the road, plagues and waking peoples now have four tellings each, and there are ten sicknesses. Every variant says only what the state says.

## Panels at phone size
Went through every Sandbox panel on a phone screen. A new subject now opens at its top (it kept the scroll of the last one), and the shield no longer pushes a realm's name to the middle: a grid item without a column falls into the first one and stretches it.

## A legend about what you did
Played whole Pantheon games at phone size on worlds with magic and from nothing, with a script that answers prayers, takes offers and asks the priests. No errors. The closing legend was mostly pacts and left out the player's own temples, so its eleven lines are now ranked: your grand miracles, turning points, plots and strikes first, pacts in one line, and repeats worth less each time.

## What a miracle is worth
`scripts/worth.ts` branches a game, works one miracle, and compares the share of worship 40 years on with the same world without it. The cheap miracles were fine. The two grandest were duds: a great temple won 0.05 points of worship per point of power and a holy war 0.00, against about 0.2 to 0.3 for Turn hearts and Bless harvest. Causes: gods built temples in their own capital, where everyone believed already, and a holy war was a plain war with a name. Now a temple goes where people half believe, a holy war divides its target from within, and land taken in any holy war hears the faith of whoever took it. Both are near 0.15 to 0.2, and cost a little less. Learned: measure the exciting buttons. They get used rarely, so nobody notices that they do nothing.

## The Oracle on a phone
Played at phone size. The chapter, the candles and the button that speaks your prophecies now stay in sight while the list scrolls, and so does Hide. A chapter starts at Slow, because at the old speed 66 years were gone in 17 seconds, before anyone could read the odds and act on them.

## War damage on city maps
A city now remembers each time it was taken, burned, bombed or hit by a star (`City.scars`, the latest dozen). The city map shows the wrecked quarters going dark and being rebuilt over the next decades, and the year slider has a red mark at each. Which quarter burned is the map's guess, spread from one side, but the year, the cause and the share are what happened. No history changed, because nothing here rolls dice.

## Pages for great works
The encyclopedia has a chapter for what people built. Each of the 21 kinds is drawn by rule (`render/works.ts`) with proportions from its seed, and a fallen one is the same drawing with pieces taken away, so the ruin is recognisably the building. The page says how long it stood, how it ended and what it does by the laws. The date now sits on paper, since map names ran through it, and Pantheon lists the People miracles first because those are the ones it teaches. Learned: draw the whole thing first and break it second.

## Clever gods, tired miracles and stolen prayers
Asked for: smarter bots, perhaps with neural networks or genetic algorithms, trained ahead of time, behind a difficulty setting. `scripts/breed.ts` plays four gods with different minds in one world, keeps the better half and mixes them. A mind is 67 numbers: how much each miracle is worth, and how that changes when ahead and when rich. `scripts/duel.ts` checks the result against the plain rivals on worlds the minds never saw, with seats swapped. The first batch took 77% of the worship where an even match gives 50% (16 games).

The winners had learned one trick: Turn hearts, two miracles out of three. That was not a clever mind, it was a hole in the rules, and the player could use it too. So a repeated miracle now costs more, and is forgotten over a generation. One that was prayed for keeps its plain price, so listening beats repeating. Clever gods also answer prayers that the player leaves waiting for 24 years or more.

They were then bred again under the new rule for 4,200 games. The four that ship take 63 to 66% of the worship from plain rivals and come first in 78 of 96 games, on worlds not used to breed or to choose them. They still like Turn hearts best, about two miracles in three, because it is still the most direct way to win. Making another miracle worth as much is open.

Learned: choose on one set of worlds and measure on another, or the best of eight looks better than it is. Learned: a search for the best player is a search for the worst rule. Look at what the winners do before being proud of them.

## Causes for the fall of realms, and things to do about them
A realm that loses a quarter of its fields now says so, rots faster and is often gone within a generation. Worshippers in Pantheon pray for dead fields and for monsters at the door. New power in worlds with magic: Wake a monster. Four new deeds. Learned: a slow law becomes a story only when someone names the moment it bites.

## City views for the space ages
Orbital cities get glass, gardens and a ship leaving. Stellar cities get spires and a road into the sky. Nothing learned except that domes need ribs to read as glass.

## City maps
Asked for: a city map with streets and buildings, all generated. `game/plan.ts` lays quarters outward in a fixed order, so the same city can be drawn at any year of its life and the old town is always inside the new one. Real things come from the simulation: the size at each date, the tools of that date (a ruler appears with the Renaissance, factories and rail later), the direction of the sea, the river and each trading partner, the works, the seat, the faith, and the dead town underneath. Learned: record growth when it happens. A plan drawn only from today's size can say nothing about its past.

## Ruins, and land that wears out
Asked for: remnants of civilisation, and new civilisation over old. Towns almost never died before: 1 in 450 over 2000 years. They needed a cause, so land now wears out (`sim/soil.ts`): thin, dry or salted soil that feeds a crowd for centuries fails, spreads to its neighbours, and rests for about 180 years. Around a fifth of towns now die. `sim/ruins.ts` does the rest: new towns prefer old stones, a dead town remembers all it knew, and digging can bring back crafts (by looking), ideas (only if the letters can be read), a dead faith, or gold. New power: Open a ruin. Learned: a mechanic about loss needs something that is truly lost. The first version found nothing to dig up, because neighbours had kept every skill.
This changed the worlds behind old links.

## Letters
Asked for: different writing systems and a sample of each language. A people now has a script (`sim/letters.ts` keeps who taught whom, `game/glyphs.ts` draws it). It uses no dice, so no old history changed in numbers, only gained lines in its chronicle. Learned: letters look like one alphabet when they share a pen, a frame and eight favourite strokes. Random strokes with none of these look like scribble. See a whole world of them with `scripts/scripts.ts`.

## Encyclopedia
Asked for: a book of each world with every picture generated, blank at first in the games. Beasts, plants, stones, people and the planet are drawn from the same numbers the simulation uses, and the same drawings walk about on the map in empty country. Learned: canvas fills with the non-zero rule cancel where two shapes wind in opposite ways, which cut a saw edge into every limb until the winding matched. Shrinking `kinds.length` inside its own loop test gave three monsters instead of five.

## Worlds with magic, and worlds from nothing
Asked for: one core of rules, with Earth as one preset among others. `nature.ts`, `deeptime.ts`, `life.ts` and `beasts.ts` do it, and Earth histories are unchanged to the last random number. Learned: evolution with only gains fills the sky with winged geniuses in 300 million years, so wings and wits now cost something. Monsters that raid every twenty years drown the chronicle, so they raid every seventy. Files that name `B.Forest` at the top must import from `kinds.ts`, because `terrain.ts` needs `nature.ts` and the circle leaves the enum undefined.

## Speed, measured
The owner wondered about three.js and Rust. Measured first, kept what we have, and wrote down why in decisions. Close-up scenery is now drawn once with a margin and slid while dragging, text widths are cached, and roads show one traveller to a patch.

## Ages to the stars, and peoples that stand still
Asked for: ages from stone tools to space and beyond, with some peoples stuck so that a god has something to do. Added two eras, a life for the worlds the arks reach, and `still.ts`. First land reaches orbit around 1500 to 1750. Also fixed: long words pushed the detail panel wider than the screen, because a grid column without `minmax(0, 1fr)` grows with its content.

## Sidebar of world events, and an interface pass
`Events.tsx` shows level 3 events newest first, grouped by age, with a sign for each kind. There are about 5 to 9 such events a century, which is a good pace for a list. While it is open the pop-up notes show one at a time. Hover styles now need a real pointer, controls answer a press, entrances use `@starting-style`, phone inputs are 16px so the page does not zoom.

## Handbook, AGENTS.md, skills and a check
So that anyone, or any agent, can carry on from a clone.

## 42c70be Towns and travellers as pictures
Feedback from the first phone test: towns looked like black dots. `folk.ts` draws six ages of town in four sizes, and what moves on roads and sea. Soldiers stand under banners when zoomed in. Learned: too many icons at once is worse than dots, so towns that would overlap a bigger one shrink to a dot.

## 5a32dca Borders while dragging
See lessons, Drawing. Median frame in software rendering went to 17 ms at phone size.
