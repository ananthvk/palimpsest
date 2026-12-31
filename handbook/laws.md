# Every law

Written by `npx tsx scripts/laws-page.ts` from `src/sim/rules/list.ts`. Do not edit it by hand. There are 88 laws. The code word is the key in that table and in `src/sim/step.ts`. A number is read with `num(w, 'key.name')`, and can be set on the page of laws in the game.

## The sky and the ground

**Fire and starlight** (`skies`). Thick air burns easily, and where nothing shields the ground a bad year of the sun ruins everything with a wire in it.

**Calamities** (`calamities`). Floods, eruptions, quakes, great waves, locusts and worse, each where the land makes it possible.

**Rivers that move** (`rivers`). Rivers carry mud from bare hills and lay it down on the plains. Between banks the bed rises above the fields, until the river breaks out, drowns the country and now and then takes another way to the sea. A careful court has it dug out in time.

- `mud` 1, from 0 to 6. How much mud the rivers carry, where 1 is usual
- `wild` 1, from 0 to 8. How often they break out and how easily they leave their beds, where 1 is usual

**Roads that open and shut** (`seasons`). Snow shuts the passes, the thaw makes mud of the northern plains, and the great rains wash out tracks in the hot countries. Paving helps, rails help more, and a frozen river is a road for sledges.

- `long` 1, from 0 to 2. How long the bad months last, where 1 is usual

**Accidents** (`accidents`). Mines, dams, powder stores, boilers, ships and reactors fail where people have them, more often where they are angry or in a hurry. Each disaster teaches some care, and quiet generations forget it. Magic that gets loose can spoil a town for centuries.

- `often` 1, from 0 to 10. How often they happen, where 1 is usual
- `spoils` 0.6, from 0 to 1. Chance that magic which gets loose beside a town leaves it changed

**Worn land** (`soil`). Thin soil that feeds a crowd wears out, the people leave, and after some quiet generations the grass is back.

**Poisoned ground** (`poison`). What the worst weapons leave behind drifts with the wind, sinks into rivers and fades slowly.

**Nothing from nothing** (`energy`). All warmth and all work take energy from somewhere. Woods grow back slowly, coal and oil never, and the smoke stays in the air.

- `need` 1, from 0 to 5. How much people burn, where 1 is usual
- `harvest` 1, from 0 to 6. How much engines, power and made fertiliser add to a harvest, where 1 is usual
- `fields` 1, from 0.1 to 10. How much coal and oil the ground holds, where 1 is usual
- `warming` 1, from 0 to 5. How much the smoke warms the world, where 1 is usual
- `hum` 1, from 0 to 6. How much power engines can draw out of ground that hums, where 1 is usual
- `sun` 1, from 0 to 6. How much power people can catch from sun and wind, where 1 is usual
- `atoms` 1, from 0 to 6. How much power there is in atoms, where 1 is usual

**What lies deeper** (`seams`). Coal, oil and ores that nobody could reach are found when somebody has the tools to look.

## Work and trade

**What is left behind** (`waste`). Towns make sewage, rubbish and smoke, hospitals and atoms make worse, and used mana leaves dregs. It lies in the street until somebody moves it. Then it lies in the river, the sea, a heap or a poorer country, or it is burned, cleaned, used again, unmade or offered to a god, each at a price.

- `made` 1, from 0 to 5. How much waste people make, where 1 is usual
- `harm` 1, from 0 to 5. How much it hurts those who live with it, where 1 is usual

**What towns build** (`civics`). Towns build what they lack: wells after thirst, walls after fire, watch houses after theft.

**Masters and pupils** (`learning`, only in worlds with a nature of their own). A craft lives in those who have it, and passes on by being taught. Each people finds its own way to teach. What nobody was told is lost.

- `pupils` 1, from 0 to 5. How readily masters take pupils
- `alone` 1, from 0 to 5. How often somebody works a craft out alone
- `reform` 1, from 0 to 6. How often a people changes how it teaches
- `weight` 1, from 0 to 4. How much good masters matter for war, health, trade and thought

**Art** (`art`, only in worlds with a nature of their own). Towns with more than they eat carve, weave and paint what they see. Schools rise against their teachers, and pieces are stolen, smashed and lost.

- `muse` 1, from 0 to 6. How much is made
- `revolt` 1, from 0 to 6. How often the young have had enough

**Houses of trade** (`traders`, only in worlds with a nature of their own). A family in a rich market puts cousins in the towns along the road and lends to kings. A king who does not pay can bring it down, and then every market it was in suffers. Others are robbed by a ruler who owes them money, or buy a small throne.

- `begin` 1, from 0 to 4. How often one begins
- `rate` 1, from 0 to 4. What a loan costs
- `refuse` 1, from 0 to 6. How often a king refuses to pay
- `seized` 1, from 0 to 8. How often a ruler takes everything they have
- `throne` 1, from 0 to 8. How often such a family takes a small realm over
- `helps` 1, from 0 to 4. What an office does for a market
- `run` 1, from 0 to 6. How easily people come for their money when a house is doubted
- `craze` 1, from 0 to 6. How often they bet on a price
- `crash` 1, from 0 to 2. How hard a failure hits the markets

**Rich and poor** (`classes`, only in worlds with a nature of their own). How far apart people live follows from who owns the land and who works it. Where the distance grows, people of one trade band together and stop working. They win, or starve, or are shot at, and sometimes a whole realm stands still. After a plague hands are dear.

- `gap` 1, from 0 to 2. How uneven towns become
- `anger` 1, from 0 to 5. How much people mind
- `bands` 1, from 0 to 5. How often they band together and stop working
- `soldiers` 1, from 0 to 4. How often soldiers are sent

**Legendary things** (`relics`, only in worlds with a nature of their own). A great master makes one thing to be remembered by. It is inherited, stolen, lost and found, and everything that happens to it is written down.

- `made` 1, from 0 to 10. How often a master makes such a thing
- `weight` 1, from 0 to 4. How much it helps whoever has it
- `words` 1, from 0 to 4. How much force the words on it have, where the ground hums

**From ore to metal** (`metals`). A metal is a row of numbers. Ore melts when the furnace is hot enough, alloys take after their parts, and the best metal for a thing is worked out.

- `heat` 1, from 0.5 to 2. How hot furnaces get, where 1 is usual
- `wits` 1, from 0 to 6. How often smiths try something new
- `arms` 1, from 0 to 4. How much better metal is worth in war
- `sky` 1, from 0 to 20. How often metal falls from the sky

**What houses are made of** (`building`). Towns build with what lies near and what they can pay for. Wood burns, mud melts, stone stays. Styles travel, mix and die.

- `lasts` 1, from 0.2 to 5. How long houses stand, where 1 is usual
- `fire` 1, from 0 to 8. How often towns burn
- `copy` 1, from 0 to 5. How much towns copy the towns they trade with
- `mix` 1, from 0 to 6. How often two styles become a third
- `fashion` 1, from 0 to 5. How soon people tire of a way of building

**Cities that touch** (`sprawl`). Two great cities that grow into each other become one place with one name.

**Trade** (`commerce`). Roads and sea lanes join places that have what the other lacks.

**Trade on the rivers** (`waterways`). A boat carries what twenty carts cannot. Goods follow the rivers where there are boats, towns grow where loads change hands, and where carts keep going from one water to the next somebody digs a canal. Armies are fed that way too.

- `pace` 1, from 0.3 to 3. How much easier water is than a road, where 1 is usual
- `gain` 0.35, from 0 to 2. How much more a trade route brings when all of it goes by river
- `canals` 1, from 0 to 5. How readily canals are dug, where 1 is usual

**Bridges** (`bridges`). Where enough goods must cross a river somebody builds a bridge, of logs, rope, roots, boats, stone or steel, as the place and its people have it. Floods and armies take it, and it falls when nobody mends it. A river that is bridged guards nobody.

- `eager` 1, from 0 to 6. How readily bridges are built, where 1 is usual

**Money and prices** (`economy`). Goods are dear where they are rare. Out of that come coins, debts, booms and ruin.

**Ruins** (`ruins`). Towns stand on older towns, and people dig up what was lost.

## Life

**Birth, hunger and moving on** (`people`, cannot be switched off). People are born where there is food, die where there is not, and walk towards better land.

**Who eats whom** (`web`). Plants live on light and water, grazers on plants, hunters on grazers. A country can be hunted empty.

- `passes` 10, from 2 to 20. Part of the energy that reaches the next level, in hundredths
- `hunting` 1, from 0 to 5. How hard people hunt, where 1 is usual

**Food that spoils** (`keeping`). Food rots on the road and in the store. Peoples find ways to keep it, and only then can towns grow large.

- `rot` 2.4, from 0 to 12. Hundredths of a load that rot in a day, before anybody does anything about it
- `wits` 1, from 0 to 8. How quickly people find ways to keep it, where 1 is usual

**Bread that travels** (`hauling`). What the fields have over goes to the towns of the same realm, as far as wheels, ships and rails can bring it. People follow it. So towns grow with the crafts of the field and the road, and what is eaten in one place is not eaten in another.

- `spare` 1, from 0 to 3. How much of a harvest can be spared, where 1 is usual
- `pull` 1.2, from 0.8 to 1.4. How much the size of a town draws bread to it. Above 1 the first town outgrows the others

**What plants do** (`herbs`). Roots, bark and flowers heal, wake, kill or bring visions. People find out by trying, mix them, grow used to them, forbid them and fight over them.

- `wits` 1, from 0 to 8. How often people try a new plant, where 1 is usual
- `craft` 1, from 0 to 8. How often somebody mixes something new, where 1 is usual
- `craving` 1, from 0 to 4. How hard it is to stop, where 1 is usual

**Causes of sickness** (`ills`). Each sickness has one true cause. People guess, ring bells, boil water, and one day somebody counts.

- `tries` 1, from 0 to 8. How often people try something against sickness, where 1 is usual

**Sickness** (`disease`). Sickness breaks out in crowds and travels along the roads that trade does.

**Great beasts** (`beasts`). Old creatures with a will of their own, that guard, bargain, raid or sleep.

**Blood** (`blood`, only in worlds with a nature of their own). What parents pass on, what changes in the passing, and children of two kinds.

## Peoples

**Finding things out** (`knowledge`, cannot be switched off). People find out what their land and their needs lead them to, and learn the rest from neighbours.

**Forgetting** (`decayKnowledge`). A craft that nobody practises any more is lost.

**Peoples that stand still** (`still`). With no strangers, no doubt and no hunger a people can live the same year for a thousand years.

**Ways of life** (`custom`). Speech and customs drift, and spread from those who are admired or feared.

**Writing** (`letters`). Peoples take their letters from a parent, a holy book or a neighbour, and change them.

**New peoples** (`ethnogenesis`). Those who live apart for long enough, or together for long enough, become somebody else.

**Peoples of other kinds** (`peoples`). What happens where different kinds of people live side by side, and which of them fade.

**The great questions** (`thought`). How large is the world, what are the stars, where does sickness come from: people ask, answer and quarrel about it.

**Marvels** (`marvels`). Books, inventors, voyages and other things that one person begins.

**Blood that carries something** (`bloodlines`, only in worlds with a nature of their own). Whoever drank from an ancient beast, was its friend, was born where the ground hums or descends from a god has something the children keep a part of.

- `often` 1, from 0 to 5. How often such a family begins
- `keeps` 1, from 0.5 to 1.4. How much of it a child keeps
- `lies` 1, from 0 to 8. How often a weak house makes it up

**Never before** (`records`). People remember that nothing like it had ever been: the largest town, the longest war, the faith that reaches everywhere. Each time it takes more.

- `far` 1, from 0.2 to 5. How far beyond the last record something must go before it is told

**Games** (`games`, only in worlds with a nature of their own). A people makes up a game from the ground it lives on. Neighbours copy it and get a rule wrong. Where many realms play the same one they meet for it every few years, and rulers sometimes forbid the game of those they rule.

- `bend` 1, from 0 to 3. How often a game comes out differently when it is copied
- `meets` 1, from 0 to 8. How often a town invites the other realms
- `peace` 1, from 0 to 10. How much meeting for a week mends between two realms
- `bans` 1, from 0 to 8. How often a ruler forbids the game of another people

**Feasts** (`feasts`, only in worlds with a nature of their own). A people keeps the days on which the land gives something, and the days on which something happened to it. The reason is forgotten before the feast is, priests bring a new one, and whoever rules a people by force learns to fear its feast days.

- `joy` 1, from 0 to 6. How much a feast takes the edge off things
- `remembers` 1, from 0 to 3. How often a victory, a sickness or a ruin gets a day of its own
- `forgets` 1, from 0 to 6. How fast people forget what a feast is for
- `claims` 1, from 0 to 6. How often priests take a feast over
- `bans` 1, from 0 to 8. How often a ruler forbids the feast of another people
- `riots` 1, from 0 to 8. How often a feast day under foreign rule ends in stones

**Towns under the sea** (`drowned`, only in worlds with a nature of their own). Where the ground sank with a town on it, the town is still there. Survivors settle elsewhere, nets catch on roofs, scholars come to doubt it, and one day a diver goes to look.

**People who run** (`flight`, only in worlds with a nature of their own). A town that is sacked, starved, burned or told how to pray loses people by the road. They walk to a town that may let them in, live there in a quarter of their own and teach what they know. Some go home, some are driven on, and most are from there one day.

- `run` 1, from 0 to 4. How many leave when something happens
- `teach` 1, from 0 to 8. How often they teach the town something
- `home` 1, from 0 to 6. How often some of them go home
- `drive` 1, from 0 to 8. How often a town drives them out
- `trade` 1, from 0 to 8. What relatives in other towns are worth to a market

**Journeys** (`journeys`, only in worlds with a nature of their own). Behind the lands a people knows, its map is empty. Now and then somebody goes to look, notes what is there, and comes home with a book, a new skill, or not at all. Whoever is missed is searched for. When people learn to fly it ends, because nothing is left to find.

- `begin` 1, from 0 to 6. How often somebody sets out
- `danger` 1, from 0 to 5. How often somebody does not come back
- `learn` 1, from 0 to 1.8. How often they bring home something useful to know
- `worth` 1, from 0 to 5. What a journey is worth to the market at home

**The elves are leaving** (`westward`, only in worlds with middle-earth). Some elves take ship every year and do not come back. Once their rings have lost their power, many more do.

- `sails` 1, from 0 to 10. How many go, where 1 is usual

## Power

**Bands and camps** (`bands`). Small groups outside any realm that roam, trade, raid and sometimes settle.

**The first realms** (`stateBirth`). Where many people live close together, somebody ends up in charge.

**Rulers** (`rule`, cannot be switched off). Rulers age, choose, spend, die and are followed by somebody else.

- `risings` 1, from 0 to 100. How often a rising becomes a country of its own, where 1 is usual and 0 is never

**Law books** (`statutes`). Each realm keeps laws that came from its customs, its rulers and its accidents.

**Plots at court** (`intrigue`). Houses scheme, spies listen, and somebody is always owed something.

**People outside the law** (`outlaws`). Robbers, pirates, smugglers, dealers, assassins and those who collect rent on other people’s fear. They begin where there is something to take and nobody watching, follow the trade routes, buy judges, fight each other, and end on a rope, in an office or on a throne.

- `often` 1, from 0 to 8. How many begin, where 1 is usual
- `law` 1, from 0 to 5. How hard the law looks for them, where 1 is usual
- `knives` 1, from 0 to 8. How often somebody pays for a murder, where 1 is usual

**Marriage and inheritance** (`family`). Each people settles how to marry, what a child born outside a marriage is worth and who inherits, from its land and from what has gone wrong before. Ruling families live by it, and now and then fight over it.

- `war` 1, from 0 to 3. How easily brothers and sisters fight over a crown, where 1 is usual
- `outside` 1, from 0 to 5. How many children are born outside a marriage, where 1 is usual
- `change` 1, from 0 to 5. How willing peoples are to change such customs, where 1 is usual

**Vices and virtues** (`vices`). What a ruler cannot resist, and what a ruler will not do, and what follows from both.

**One faith, one people** (`unity`). Some rulers want everybody to be the same. Some people bow, some leave, some rise.

**Regions that go their own way** (`regions`). The parts of a large realm grow apart from the capital, more so where they are far, different or have no enemy to fear together.

- `pull` 1, from 0 to 4. How strongly regions want to rule themselves
- `distance` 1, from 0 to 4. How much distance from the capital counts
- `peace` 1, from 0 to 4. How much it loosens a realm to have no rival
- `grants` 1, from 0 to 2. How readily a capital grants self rule
- `plots` 1, from 0 to 4. How often regions conspire and leave together
- `minds` 1, from 0.1 to 5. How many provinces one court can look after, where 1 is usual

**Leagues** (`leagues`). Realms bind themselves together, and fall out.

**Banners** (`banners`). A realm makes a flag when it needs to be told apart.

**Trials** (`trials`, only in worlds with a nature of their own). Now and then somebody stands before a court because of a law of the land. The world knows whether they did it, and the court only knows what it is told. A judge can be bought, a stranger is believed less, and pain makes people confess. A wrong verdict can come out after years, and then the law may change because of one name.

- `often` 1, from 0 to 8. How many cases are heard of, where 1 is usual
- `did` 1, from 0 to 1.5. How often the accused did it, where 1 is usual
- `paid` 1, from 0 to 5. How often judges are paid
- `out` 1, from 0 to 8. How often the truth comes out
- `change` 1, from 0 to 2.5. How often a case changes the law

## War

**Neighbours** (`diplomacy`, cannot be switched off). Fear, envy, old wars and marriages decide who fights whom.

- `swallow` 1, from 0 to 3. How often a beaten realm vanishes whole, where 1 is usual
- `peace` 1, from 0 to 5. How readily those at war come to terms before they are worn out, where 1 is usual
- `temper` 1, from 0 to 5. How easily a ruler goes to war with a neighbour, where 1 is usual

**Raids** (`raids`). Small fights short of war: cattle taken by night, a boundary stone moved by hand.

**Ways of war** (`tactics`). Somebody tries a new way to fight. It works, and the losers copy it.

**Bread for armies** (`lines`). An army eats what it finds and what is carried to it. Far from home it goes hungry, and wagons can be burned.

- `raiders` 1, from 0 to 5. How often raiders find the wagons, where 1 is usual
- `forage` 0.45, from 0 to 1. How well an army can live off the land

**Wars over goods** (`scramble`). What is dear at home and lies in the ground of somebody else is worth a war, even across a sea.

- `will` 1, from 0 to 8. How ready realms are to fight for goods, where 1 is usual

**Forts** (`forts`). Strong places are built where armies have to pass.

**The last weapons** (`late`). When there is nothing left to invent, the question is whether anybody can stop.

**Shelters** (`shelters`). Some go below when the worst happens. Later a door opens.

**Soldiers for hire** (`companies`, only in worlds with a nature of their own). An army that is sent home without its wages stays together under a captain and fights for whoever pays. Without pay it changes sides, helps itself in a town, or takes the throne it is guarding.

- `begin` 1, from 0 to 3. How often a war leaves such a company behind
- `price` 1, from 0 to 4. What they cost
- `worth` 1, from 0 to 3. What they add to an army
- `throne` 1, from 0 to 8. How often a captain who is not paid takes the crown

## Belief

**Faiths** (`belief`). Prophets, splits, missions and doubt.

**Great works** (`wonders`). Temples, walls and towers that take longer than a life.

**The sky and its stories** (`heavens`, only in worlds with a nature of their own). What people see above them, and the calendar and tales they make from it.

**Gods** (`divine`, only in worlds with a nature of their own). What enough people pray to begins to answer. Gods rise, quarrel, fade and are forgotten.

**Steps to godhood** (`godhood`, only in worlds with a nature of their own). Whoever is prayed to climbs, from a name to a shrine to half a god, and half gods go to war. Gods climb too, from new to true, and any that is not high enough can be killed. One that holds more than it can carry lets it out on its people, or comes apart into two.

- `climb` 1, from 0 to 5. How easily gods rise, where 1 is usual
- `field` 1, from 0 to 4. What half a god is worth in a battle, where 1 is usual
- `die` 1, from 0 to 6. How easily gods die, where 1 is usual
- `strain` 1, from 0 to 5. How fast a god that holds too much comes apart. 0 lets gods grow without a bound

**Gods and engines** (`engines`, only in worlds with a nature of their own). Who knows how a thing is done needs no god to do it, and who has a god for it need not know how. Realms lean one way or the other, by what each has done for them and to them. Gods hear less where engines run, engines are slower where gods watch, and each side sometimes hits the other. A few realms learn to live with both.

- `gods` 1, from 0 to 4. How much gods weigh with people, where 1 is usual
- `engines` 1, from 0 to 4. How much engines weigh with people, where 1 is usual
- `clash` 1, from 0 to 6. How often the two come to blows, where 1 is usual

**Souls** (`souls`, only in worlds with souls). What can think leaves a soul when it dies. Each goes back into the quiet after a while and is born again, and a new one only grows when nobody is waiting. Gods that have answered make lands for their dead. Whoever finds no way in stays near home, haunts it, is put to work by those who bind the dead, or is eaten.

- `haunts` 1, from 0 to 6. How many of the dead stay, where 1 is usual
- `possess` 1, from 0 to 8. How often the murdered put on a ruler
- `binders` 1, from 0 to 8. How many people learn to use the dead
- `feast` 1, from 0 to 8. How hungry dark gods are
- `thin` 1, from 0 to 5. How hard it is on births when souls run short

**Spirits** (`spirits`, only in worlds with souls). A river, a wood or a dead queen that was talked to for long enough wakes, and stays. Spirits help and harm, and sign contracts with rulers: something they can give, for a price that is a nuisance in the end.

- `wake` 1, from 0 to 8. How often things wake by themselves
- `sign` 1, from 0 to 8. How often rulers go and ask

**Rebirth** (`rebirth`, off until switched on, only in worlds with souls). Now and then somebody is born who remembers bits of a life before. Rulers may come back to claim what was theirs, and when somebody you follow dies you can look for who they are next.

- `often` 1, from 0 to 20. How often a ruler has been somebody before

**The shadow** (`shadow`, only in worlds with middle-earth). A dark power grows while its realm stands, lends its armies strength, and draws in everybody who leans its way. It looks for the ring it lost. If somebody destroys the ring first, that is the end of it.

- `grows` 1, from 0 to 6. How fast it grows, where 1 is usual
- `arms` 1, from 0 to 3. What it adds to its armies, where 1 is usual
- `pull` 1, from 0 to 6. How hard it pulls at others, where 1 is usual
- `find` 1, from 0 to 20. How likely it is to find the ring, where 1 is usual
- `quest` 1, from 0 to 20. How likely somebody is to destroy the ring, where 1 is usual

## Stranger things

**Going back** (`goingback`, off until switched on, only in worlds with a nature of their own). The page of a dead ruler gets a button. It turns the world back to the first day of the reign, and the ruler knows everything that is going to happen, down to how it ends.

**Machines that think** (`machines`). Late in history something wakes that was built to count.

**Cities above and below** (`heights`). Cities that float, and cities that never see the sun.

**Magic** (`magic`, only in worlds with mana). Power is drawn from somewhere, held somehow and paid for by somebody. What is used up comes back slowly. Those who understand it waste less and die less.

- `force` 1, from 0 to 4. How much magic can do
- `price` 1, from 0 to 4. How much it costs and wastes
- `wild` 1, from 0 to 8. How often it gets away from its masters

**The paths of the Beyonders** (`paths`, only in worlds with mysteries). People drink their way up 22 paths. There is only so much power on each, so the top is narrow, and whoever climbs before the last step is digested may stop being a person.

- `madness` 1, from 0 to 6. How easily they lose control, where 1 is usual
- `recruits` 1, from 0 to 6. How often somebody new begins, where 1 is usual
- `hunts` 1, from 0 to 3. How often churches go after the others, where 1 is usual
- `escapes` 1, from 0 to 20. How often a sealed artifact gets out, where 1 is usual
- `arms` 1, from 0 to 3. What they add to armies, where 1 is usual

**Scenarios and constellations** (`stream`, only in worlds with omniscient). Trials fall on towns while gods look on. They back one survivor each, live on the stories that come of it, and pay in probability for everything they do openly.

- `often` 1, from 0 to 3. How often a scenario opens, where 1 is usual
- `kills` 1, from 0 to 4. How deadly it is, where 1 is usual
- `price` 1, from 0 to 6. What an open act costs in probability, where 1 is usual
- `arms` 1, from 0 to 3. What backed people add to armies, where 1 is usual
