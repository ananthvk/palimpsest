# Worlds other than Earth

Status: designed, being built. See the roadmap for what is done.

## Aim

One set of rules, many natures. The laws of food, knowledge, reach and grudges never change. What changes is what they act on: which plants feed people, which beasts can be ridden, which metal takes an edge, what burns, and whether something flows under the ground that some people can use. The history that follows should feel different because the world is different, not because it was given other words.

## Presets

| Preset | Nature |
| --- | --- |
| Earth | Copper, iron, horses, coal. Exactly the old behaviour, so old links keep working. Used when a config names no preset |
| Magic | A familiar land with mana in it, strongest along lines in the ground. Dragons, enchantment, wards, and an age of mages beside the age of steam |
| Generated | Everything drawn from the seed: sun, seasons, seas, plants, beasts, metals, fuels, and the shape of the people themselves |

## How it works

- `MapConfig` has an optional `nature`. Its absence means Earth.
- A nature is a pure function of the config, so it is never stored.
- The simulation keeps thinking in **roles**: a soft ore for first blades, a common hard ore, a mount, a fuel, a second fuel. Earth fills them with copper, iron, horses, coal and oil. Another world fills them with something that has **properties**, such as hardness, abundance and heat, and the strength of each tech is computed from those. A world with no good mount has no steppe empires. A world where the common ore is harder than the rare one skips its bronze age.
- Names of things come from a word maker that belongs to the world, not to a people.
- Before year one of a generated world, a short **deep time** is simulated: lineages spread over the empty map, adapt, split and die out. What is alive at the end is the wildlife, and the cleverest social lineage becomes the people.
