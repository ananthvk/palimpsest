# Benchmark V1

Written by `bench/run.ts`. Do not edit by hand. How it works is told in [the page about benchmarks](../README.md).

Fixed since 2026-12-31, seal `fa5c433530`. A plus after a commit means that the simulation had changes that were not committed yet.

| When (UTC) | Level | What had changed | Commit | Simulation | Score | Worst world | Change of the same seeds (95%) | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [2026-12-31 12:55](runs/2026-12-31-1255-c6a41f0-normal.json) | normal | Dead towns lose their trade the same year, nobody crowns the dying, very old rulers die, the sea counts its dirt as a share | c6a41f0+ | `5a7e296837` | 96.2 | 92 |  | broken, accepted | Accepted: The two rulers over a hundred were given back up to forty years by a god, which the judges of V1 do not know. magic 2 has a ruler over a hundred years old, in 640: Zikuth of Seemithish Principality (85), 118. magic 3 has a ruler over a hundred years old, in 1420: Zongnaa II of Holy State of Nomonza (196), 111 |
| [2026-12-31 12:43](runs/2026-12-31-1243-c6a41f0-normal.json) | normal | Nobody trades with a town that died this year, nobody crowns the dying | c6a41f0+ | `36204a0c08` | 96.0 | 92 |  | broken | Something runs away in earth 3, w.waste.sea: 1.4e+2 4.7e+2 1.4e+3 4.0e+3. magic 2 has a ruler over a hundred years old, in 640: Zikuth of Seemithish Principality (85), 118. magic 3 has a ruler over a hundred years old, in 1420: Zongnaa II of Holy State of Nomonza (196), 111. Something runs away in generated 4, w.waste.sea: 43 1.8e+2 6.0e+2 1.8e+3 |

## Level normal, number by number

The run of 2026-12-31 12:55 at c6a41f0, the first one. Each world by itself stands in [the file of the run](runs/2026-12-31-1255-c6a41f0-normal.json).

| Mean of | All 30 worlds | Before | earth, 1500 years | magic, 1500 years | fantasy, 1500 years | generated, 1500 years |
| --- | --- | --- | --- | --- | --- | --- |
| **Score** | 96 |  | 96 | 94 | 97 | 97 |
| growth of mankind before steam, % a year | 0.18 |  | 0.18 | 0.17 | 0.19 | 0.17 |
| fastest fifty years of growth after steam, % a year | 0.31 |  | 0.31 |  | 0.39 | 0.24 |
| worst fall within a century, % of mankind lost | 6.48 |  | 6.22 | 7.14 | 8.24 | 5.97 |
| largest realm in a usual year, % of all land | 9.76 |  | 9.70 | 9.17 | 9.73 | 10 |
| largest realm ever, % of all land | 22 |  | 21 | 22 | 26 | 24 |
| realms, counted as if all were equally large | 13 |  | 15 | 11 | 11 | 11 |
| people nobody rules, late in the world, % | 1.10 |  | 0.94 | 1.55 | 1.21 | 1.49 |
| land that changes hands, % a year | 0.97 |  | 0.97 | 1.02 | 0.96 | 0.94 |
| mean life of a realm, years | 106 |  | 105 | 95 | 117 | 115 |
| spread of those lives against their mean | 1.19 |  | 1.19 | 1.26 | 1.24 | 1.09 |
| mean reign, years | 19 |  | 19 | 18 | 19 | 20 |
| monarchs who died by violence, % | 7.76 |  | 7.39 | 9.54 | 8.09 | 8.07 |
| mean time a house rules, years | 66 |  | 66 | 61 | 68 | 67 |
| mean war, years | 3.71 |  | 3.71 | 3.68 | 3.80 | 3.68 |
| time a realm of some size is at war, % | 35 |  | 36 | 35 | 32 | 34 |
| people who live where a war is fought, % | 4.23 |  | 4.29 | 4.43 | 3.59 | 4.30 |
| part of the war dead that fell in the deadliest tenth of wars, % | 45 |  | 44 | 45 | 49 | 48 |
| dead in wars, % of people in a century | 3.34 |  | 3.38 | 3.43 | 3.17 | 3.22 |
| steepness of town sizes by rank | 0.67 |  | 0.68 | 0.62 | 0.66 | 0.67 |
| people in towns before steam, % | 7.18 |  | 6.83 | 8.07 | 7.88 | 7.72 |
| people in towns long after steam, % | 34 |  | 34 |  |  |  |
| largest town before steam, thousands | 878 |  | 856 | 771 | 1000 | 979 |
| largest town ever, thousands | 8906 |  | 8906 |  |  |  |
| towns at a river or a coast, % | 61 |  | 59 | 64 | 63 | 63 |
| largest faith, % of people | 32 |  | 31 | 25 | 29 | 39 |
| faiths with more than 1% of people | 9.20 |  | 8.80 | 12 | 12 | 7.25 |
| largest people, % of all | 30 |  | 25 | 33 | 34 | 45 |
| years from writing to printing | 736 |  | 736 |  |  |  |
| years from printing to steam | 155 |  | 155 |  |  |  |
| years from steam to the atom | 225 |  | 225 |  |  |  |
| years with at least one war somewhere, % | 98 |  | 98 | 96 | 96 | 97 |
| years with a large war, one that kills a thousandth of mankind, % | 53 |  | 50 | 62 | 57 | 55 |
| large wars in a century | 12 |  | 11 | 14 | 14 | 13 |
| people whose realm is at war, near or far, % | 39 |  | 40 | 37 | 38 | 40 |
| time a realm of some size has a war on its own land, % | 27 |  | 27 | 27 | 24 | 27 |
| ruled land where a war is fought, % | 5.13 |  | 5.19 | 4.93 | 4.67 | 5.33 |
| great events in a century | 7.05 |  | 5.91 | 11 | 12 | 5.80 |
| longest time without one, years | 104 |  | 106 | 68 | 79 | 139 |
| changes of the largest realm in 1000 years | 19 |  | 19 | 19 | 16 | 17 |
| giants that fell within a century | 5.20 |  | 5.50 | 6.00 | 3.67 | 4.25 |
| large realms that nearly ended and came back | 2.03 |  | 2.50 | 1.67 | 1.00 | 0.75 |
| kinds of event, if all were equally common | 5.27 |  | 4.78 | 6.95 | 7.09 | 5.13 |
| lines told before within 200 years, part | 0.19 |  | 0.20 | 0.19 | 0.18 | 0.20 |
| how far a world is from the others of its kind | 0.17 |  | 0.16 | 0.13 | 0.23 | 0.20 |

## Level deep

Not run yet.
