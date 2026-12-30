# Worlds other than Earth

Status: live.

## Aim

One set of rules, many natures. The laws of food, knowledge, reach and grudges never change. What changes is what they act on: which plants feed people, which beasts can be ridden, which metal takes an edge, what burns, and whether something flows under the ground that some people can use. The history that follows should feel different because the world is different, not because it was given other words.

## Presets

| Preset | Nature |
| --- | --- |
| Earth | Copper, iron, horses, coal. Exactly the old behaviour, so old links keep working. Used when a config names no preset |
| Magic | A familiar land with mana in it, strongest along lines in the ground. Dragons, enchantment, wards, and an age of mages beside the age of steam |
| Generated | Everything drawn from the seed: sun, seasons, seas, plants, beasts, metals, fuels, and the shape of the people themselves |
| Fantasy | The magic world, with six to eleven kinds of people out of 38, dealt anew for each seed. See `sim/fantasy.ts`, `sim/morekinds.ts`, `sim/peoples.ts` |
| Creatures only | A generated world where any creature at all can be a people. See `sim/creatures.ts` |

Beside the natures there are:

- **The Earth map** with made names (`shape: 'earth'`), and **Our own past** (`real: true`, `src/sim/real/`), with real peoples in their homelands. It begins with the first fields. Systems that would be made up about real peoples are left out (`MADE_UP` in `step.ts`).
- **Worlds from books** (`fiction`), see [fiction.md](fiction.md).
- **Ready worlds**, which are only settings: steam and brass, sun and gardens, castles for ever, a drowned one and more. One entry each in `src/ui/builder/recipes.ts`.
- **A world locked in an age** (`until`): knowledge stops there and everything else goes on.

## How it works

- `MapConfig` has an optional `nature`. Its absence means Earth.
- A nature is a pure function of the config, so it is never stored.
- The simulation keeps thinking in **roles**: a soft ore for first blades, a common hard ore, a mount, a fuel, a second fuel. Earth fills them with copper, iron, horses, coal and oil. Another world fills them with something that has **properties**, such as hardness, abundance and heat, and the strength of each tech is computed from those. A world with no good mount has no steppe empires. A world where the common ore is harder than the rare one skips its bronze age.
- Names of things come from a word maker that belongs to the world, not to a people.
- Before year one of a generated world, a short **deep time** is simulated: lineages spread over the empty map, adapt, split and die out. What is alive at the end is the wildlife, and the cleverest social lineage becomes the people.

## Where it is

| File | Does |
| --- | --- |
| `sim/life.ts` | Types and Earth's own tables: beasts, plants, matter, humans. The word maker |
| `sim/deeptime.ts` | 60 epochs of 10 million years. Every world settles early on a limb count and is stuck with it. Wits pay only for the social, the omnivorous and the handed |
| `sim/nature.ts` | `skyOf` (before the map), `natureOf` (after it), `dress` (puts this world's names and strengths on the shared tech tree) |
| `sim/beasts.ts` | Great beasts of land and sea: raids, tribute, guarding, hunts, hoards. Only where there is mana, unless asked for. Also storms of wild mana |
| `sim/beastmind.ts` | What a beast is like and how it chooses to live |
| `scripts/nature.ts` | Prints a world: `npx tsx scripts/nature.ts 3 wild 1500` |

The nature hangs on the map as `m.nat`, so the page gets it with the map. On Earth `m.nat` is missing and nothing changes: `scripts/print.ts` prints a fingerprint to prove it.

`TECHS` is one global table, and `dress` changes it in place. It runs at `createWorld` and at every `step`, and does nothing when the right world is already dressed. If you ever run two worlds of different natures in turn in one thread, call `dress` before reading `TECHS`.

## Kinds of people

`Culture.kind` points into `nature.folk`. Kinds have a home country, a lifespan, a birth rate and leanings. They mix slowly, learn from each other less, never blend into one new people, and resent each other's rule a little more. These numbers are on differences of nature between invented species. They never describe real people.

## Switches

`MapConfig.off` is a sum of `OFF.still` (1), `OFF.loss` (2) and `OFF.luck` (4). With luck off, thought adds up in `Culture.idea` and the next idea comes when enough of it has gathered, more for a later age. The first version skipped the crowd check and went from guns to starships in forty years.

## Letters

Writing is hard to think of and easy to borrow. When a quarter of a people live where writing is known, they take letters from their parent people, or the people whose faith they hold, or the neighbour they touch most. Only if none of these can write do they make up their own. The record is `Culture.scr`: a seed, and one number for each time the script passed on. `game/glyphs.ts` grows everything from those: what a sign stands for (sound, syllable, word), the pen, the direction, the shapes. Each passing on swaps some shapes, so related scripts look related. When a people dies and no living script descends from theirs, no one alive can read it.

## Soil and ruins

Every cell has `w.soil`, from 0 (rested) to 1 (spent), then 2 (failed). It rises where a crowd eats close to all the land can give, faster on thin or dry soils and on salted river fields, slower with crop rotation, and not at all with fertiliser. A failed cell gives a tenth of its food and makes its neighbours fail sooner, so whole regions go together. After about 180 years it is good again. Bless harvest restores it. The Land map shows it pale. The switch `OFF.soil` turns it off.

A dead town keeps `k0`, `k1`, `cul` and `rel`: what it knew, whose it was, what it believed. `reads()` in `ruins.ts` decides if anyone can read it. Measure with `npx tsx scripts/ruins.ts <seed> <years>`.
