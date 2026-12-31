# Benchmark V1

Written by `bench/run.ts`. Do not edit by hand. How it works is told in [the page about benchmarks](../README.md).

Fixed since 2026-12-31, seal `fa5c433530`. A plus after a commit means that the simulation had changes that were not committed yet.

| When (UTC) | Level | What had changed | Commit | Simulation | Score | Worst world | Change of the same seeds (95%) | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [2026-12-31 17:50](runs/2026-12-31-1750-6533f70-normal.json) | normal | River trade, bridges, canals, floods and rivers that move | 6533f70 | `433f28af2d` | 96.7 | 94 | 0.3 (-0.6 to 1.3) | broken, accepted | Accepted: The number named is the count of all ships ever lost, a running total that can only grow. In earth 18 it was larger before the change (1,141 at year 1500, now 1,071). The mean of all worlds went up.. Something runs away in earth 5, w.woes.ships: 9.0 88 4.0e+2 1.6e+3. Something runs away in earth 18, w.woes.ships: 9.0 1.1e+2 4.0e+2 1.1e+3 |
| [2026-12-31 15:52](runs/2026-12-31-1552-3eb9a39-normal.json) | normal | A court looks after fewer provinces, first towns outgrow the others, last short lists | 3eb9a39+ | `24a2cf3cce` | 96.4 | 89 | -0.4 (-1.4 to 0.6) | broken, accepted | Accepted: The mean moved by less than luck. The army named in earth 5 is a strength worked out anew each year from people and crafts, in the largest realm of a world whose people grew more than fivefold: the known false alarm of V1.. Something runs away in earth 5, w.pol.*.mil: 5.9e+2 3.3e+3 9.7e+3 2.7e+4 |
| [2026-12-31 15:50](runs/2026-12-31-1550-3eb9a39-normal.json) | normal | Towns say what they are really built of | 3eb9a39 | `3fbf843928` | 96.9 | 92 | 0.1 (-0.6 to 0.7) | broken, accepted | Accepted: The ruler of 114 was given back 40 years by a god, which the judges of V1 do not know. magic 3 has a ruler over a hundred years old, in 540: Okhaonga of Aozanzaongish Principality (57), 114 |
| [2026-12-31 14:42](runs/2026-12-31-1442-33da741-normal.json) | normal | Vast faiths break by regions | 33da741 | `1ac10b03fe` | 96.8 | 91 | 0.0 (0.0 to 0.0) | same | Not a single world changed |
| [2026-12-31 14:30](runs/2026-12-31-1430-81eaad6-normal.json) | normal | A finding of the benchmark is not a failure | 81eaad6 | `143016cbd3` | 96.5 | 92 | 0.2 (-0.3 to 0.8) | worse | Duller: giants that fell within a century, from 5.20 to 4.27. Better: fastest fifty years of growth after steam, % a year, from 0.312 to 0.594 |
| [2026-12-31 14:25](runs/2026-12-31-1425-81eaad6-normal.json) | normal | Living faiths take turns to split, vast ones lose whole regions | 81eaad6+ | `8337616933` | 96.8 | 91 | 0.5 (-0.1 to 1.2) | broken, accepted | Accepted: The town with more people than its province is a flying city that had drifted over a desert, which the judges of V1 do not know. magic 3 has a town with more people than its province, in 1280: Muytl: 40 of 0 |
| [2026-12-31 14:16](runs/2026-12-31-1416-3afd3ed-normal.json) | normal | Nobody is forgotten when a realm is absorbed | 3afd3ed | `143016cbd3` | 96.5 | 92 | 0.2 (-0.3 to 0.8) | worse | Duller: giants that fell within a century, from 5.20 to 4.27. Better: fastest fifty years of growth after steam, % a year, from 0.312 to 0.594 |
| [2026-12-31 14:04](runs/2026-12-31-1404-4dabaed-normal.json) | normal | Mankind grows after steam | 4dabaed | `f7907c6bc2` | 96.5 | 92 | 0.2 (-0.3 to 0.8) | worse | Duller: giants that fell within a century, from 5.20 to 4.27. Better: fastest fifty years of growth after steam, % a year, from 0.312 to 0.625 |
| [2026-12-31 13:32](runs/2026-12-31-1332-08ef99e-normal.json) | normal | Fields give 2.5 times as much once engines, power and made fertiliser reach them, children live once there is medicine, the sea takes four times as much dirt | 08ef99e+ | `dd83c7bb3f` | 96.4 | 92 | 0.1 (-0.6 to 0.8) | broken | fantasy 1 has believers in a faith that is gone, in 1220: Path of Umun |
| [2026-12-31 13:15](runs/2026-12-31-1315-08ef99e-deep.json) | deep | Dead towns lose their trade, and nobody crowns the dying | 08ef99e | `5a7e296837` | 96.0 | 87 |  | broken | Something runs away in earth 107, w.cities.*.fed: 45 1.5e+2 4.8e+2 1.5e+3. Something runs away in earth 110, w.pol.*.gold: 22 1.6e+2 8.0e+2 4.7e+3. magic 108 has a ruler over a hundred years old, in 1060: Osus of Leash of Acanfeis (181), 110. Something runs away in generated 107, w.pol.*.gold: 1.2e+2 6.1e+2 1.9e+3 5.6e+3. earth 202 has land that belongs to a dead realm, in 1360: Republic of Kramo |
| [2026-12-31 12:55](runs/2026-12-31-1255-c6a41f0-normal.json) | normal | Dead towns lose their trade the same year, nobody crowns the dying, very old rulers die, the sea counts its dirt as a share | c6a41f0+ | `5a7e296837` | 96.2 | 92 |  | broken, accepted | Accepted: The two rulers over a hundred were given back up to forty years by a god, which the judges of V1 do not know. magic 2 has a ruler over a hundred years old, in 640: Zikuth of Seemithish Principality (85), 118. magic 3 has a ruler over a hundred years old, in 1420: Zongnaa II of Holy State of Nomonza (196), 111 |
| [2026-12-31 12:43](runs/2026-12-31-1243-c6a41f0-normal.json) | normal | Nobody trades with a town that died this year, nobody crowns the dying | c6a41f0+ | `36204a0c08` | 96.0 | 92 |  | broken | Something runs away in earth 3, w.waste.sea: 1.4e+2 4.7e+2 1.4e+3 4.0e+3. magic 2 has a ruler over a hundred years old, in 640: Zikuth of Seemithish Principality (85), 118. magic 3 has a ruler over a hundred years old, in 1420: Zongnaa II of Holy State of Nomonza (196), 111. Something runs away in generated 4, w.waste.sea: 43 1.8e+2 6.0e+2 1.8e+3 |

## Level normal, number by number

The run of 2026-12-31 17:50 at 6533f70, held against that of 2026-12-31 15:52 at 3eb9a39. Each world by itself stands in [the file of the run](runs/2026-12-31-1750-6533f70-normal.json).

| Mean of | All 30 worlds | Before | earth, 1500 years | magic, 1500 years | fantasy, 1500 years | generated, 1500 years |
| --- | --- | --- | --- | --- | --- | --- |
| **Score** | 97 | 96 | 97 | 97 | 98 | 96 |
| growth of mankind before steam, % a year | 0.18 | 0.18 | 0.18 | 0.18 | 0.19 | 0.16 |
| fastest fifty years of growth after steam, % a year | 0.54 | 0.56 | 0.58 |  | 0.54 | 0.40 |
| worst fall within a century, % of mankind lost | 5.44 | 5.19 | 5.14 | 7.76 | 6.03 | 4.77 |
| largest realm in a usual year, % of all land | 8.90 | 9.00 | 8.82 | 9.29 | 7.91 | 9.80 |
| largest realm ever, % of all land | 19 | 19 | 18 | 23 | 18 | 17 |
| realms, counted as if all were equally large | 15 | 15 | 16 | 12 | 13 | 11 |
| people nobody rules, late in the world, % | 1.01 | 0.99 | 0.95 | 1.19 | 0.70 | 1.40 |
| land that changes hands, % a year | 1.00 | 1.02 | 1.02 | 1.06 | 0.86 | 0.93 |
| mean life of a realm, years | 107 | 105 | 108 | 99 | 107 | 105 |
| spread of those lives against their mean | 1.19 | 1.20 | 1.18 | 1.17 | 1.31 | 1.20 |
| mean reign, years | 19 | 19 | 19 | 19 | 20 | 19 |
| monarchs who died by violence, % | 7.96 | 7.86 | 7.77 | 9.29 | 8.67 | 7.40 |
| mean time a house rules, years | 66 | 65 | 66 | 62 | 67 | 65 |
| mean war, years | 3.72 | 3.70 | 3.72 | 3.72 | 3.79 | 3.62 |
| time a realm of some size is at war, % | 35 | 36 | 36 | 37 | 31 | 34 |
| people who live where a war is fought, % | 4.48 | 4.33 | 4.53 | 4.71 | 3.66 | 4.67 |
| part of the war dead that fell in the deadliest tenth of wars, % | 48 | 48 | 48 | 46 | 49 | 47 |
| dead in wars, % of people in a century | 3.60 | 3.56 | 3.69 | 3.71 | 3.13 | 3.45 |
| steepness of town sizes by rank | 0.73 | 0.73 | 0.74 | 0.69 | 0.68 | 0.76 |
| people in towns before steam, % | 7.02 | 7.10 | 6.80 | 7.80 | 8.12 | 6.67 |
| people in towns long after steam, % | 32 | 31 | 32 |  |  |  |
| largest town before steam, thousands | 1033 | 1048 | 1032 | 1108 | 1014 | 993 |
| largest town ever, thousands | 17389 | 15104 | 17389 |  |  |  |
| towns at a river or a coast, % | 62 | 61 | 61 | 66 | 65 | 60 |
| largest faith, % of people | 35 | 32 | 34 | 43 | 34 | 37 |
| faiths with more than 1% of people | 9.13 | 9.67 | 9.40 | 9.67 | 10 | 6.75 |
| largest people, % of all | 29 | 30 | 27 | 30 | 28 | 38 |
| years from writing to printing | 719 | 726 | 719 |  |  |  |
| years from printing to steam | 169 | 166 | 169 |  |  |  |
| years from steam to the atom | 162 | 161 | 162 |  |  |  |
| years with at least one war somewhere, % | 98 | 98 | 99 | 97 | 96 | 96 |
| years with a large war, one that kills a thousandth of mankind, % | 57 | 54 | 56 | 60 | 61 | 57 |
| large wars in a century | 13 | 12 | 12 | 14 | 13 | 13 |
| people whose realm is at war, near or far, % | 40 | 40 | 40 | 41 | 35 | 41 |
| time a realm of some size has a war on its own land, % | 26 | 27 | 27 | 28 | 24 | 26 |
| ruled land where a war is fought, % | 5.40 | 5.37 | 5.54 | 5.37 | 4.60 | 5.33 |
| great events in a century | 7.70 | 8.06 | 6.70 | 11 | 13 | 6.30 |
| longest time without one, years | 92 | 108 | 101 | 70 | 47 | 97 |
| changes of the largest realm in 1000 years | 19 | 20 | 19 | 16 | 19 | 19 |
| giants that fell within a century | 4.60 | 5.20 | 5.10 | 3.33 | 3.00 | 4.25 |
| large realms that nearly ended and came back | 2.83 | 3.07 | 2.90 | 3.00 | 3.00 | 2.25 |
| kinds of event, if all were equally common | 5.41 | 5.21 | 4.83 | 6.83 | 7.44 | 5.73 |
| lines told before within 200 years, part | 0.20 | 0.19 | 0.20 | 0.20 | 0.18 | 0.19 |
| how far a world is from the others of its kind | 0.15 | 0.16 | 0.15 | 0.11 | 0.16 | 0.16 |

### What changed since then, seed by seed

Over 30 pairs of the same seed before and after. The true mean lies in the interval with 95% confidence. One that has zero inside may be luck. Grades go from 0 to 1, and only those that moved are listed.

| | Mean change | Median | Standard deviation | 95% interval | Worst world | Worlds that gained |
| --- | --- | --- | --- | --- | --- | --- |
| **Score** | +0.34 | +0.48 | 2.50 | −0.59 to +1.28 | −4.12 (generated 2) | 57% |
| Drama: great events in a century | −0.35 | −0.23 | 1.16 | −0.79 to +0.08 | −2.93 (earth 4) | 40% |
| Drama: longest time without one, years | −16 | −1.50 | 51.15 | −35 to +3.40 | −189 (earth 17) | 40% |
| Drama: changes of the largest realm in 1000 years | −0.78 | +0.00 | 5.07 | −2.67 to +1.12 | −10 (earth 1) | 47% |
| Drama: large realms that nearly ended and came back | −0.23 | +0.00 | 2.28 | −1.09 to +0.62 | −6.00 (earth 8) | 33% |
| Drama: giants that fell within a century | −0.60 | −1.00 | 2.63 | −1.58 to +0.38 | −7.00 (earth 12) | 30% |
| Drama: kinds of event, if all were equally common | +0.20 | +0.22 | 0.40 | +0.05 to +0.35 | −0.58 (magic 2) | 70% |
| Drama: lines told before within 200 years, part | +0.01 | +0.01 | 0.02 | −0.00 to +0.01 | −0.04 (earth 5) | 63% |
| Drama: how far a world is from the others of its kind | −0.00 | −0.00 | 0.03 | −0.02 to +0.01 | −0.07 (earth 20) | 40% |
| Grade: fastest fifty years of growth after steam, % a year | +0.01 | +0.00 | 0.06 | −0.03 to +0.06 | −0.07 (generated 1) | 10% |
| Grade: worst fall within a century, % of mankind lost | −0.02 | +0.00 | 0.37 | −0.15 to +0.12 | −0.80 (earth 2) | 33% |
| Grade: mean life of a realm, years | +0.02 | +0.02 | 0.12 | −0.02 to +0.07 | −0.19 (earth 16) | 57% |
| Grade: largest town before steam, thousands | +0.02 | +0.00 | 0.07 | −0.01 to +0.04 | −0.15 (earth 18) | 13% |
| Grade: largest faith, % of people | +0.02 | +0.00 | 0.21 | −0.06 to +0.09 | −0.58 (earth 1) | 17% |
| Grade: largest people, % of all | +0.05 | +0.00 | 0.14 | −0.01 to +0.10 | −0.07 (earth 18) | 23% |
| Grade: years from printing to steam | +0.03 | +0.00 | 0.27 | −0.13 to +0.18 | −0.49 (earth 4) | 14% |

## Level deep, number by number

The run of 2026-12-31 13:15 at 08ef99e, the first one. Each world by itself stands in [the file of the run](runs/2026-12-31-1315-08ef99e-deep.json).

| Mean of | All 80 worlds | Before | earth, 1500 years | magic, 1500 years | fantasy, 1500 years | generated, 1500 years | earth, 6000 years |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Score** | 96 |  | 96 | 97 | 96 | 96 | 95 |
| growth of mankind before steam, % a year | 0.18 |  | 0.18 | 0.18 | 0.20 | 0.19 | 0.17 |
| fastest fifty years of growth after steam, % a year | 0.30 |  | 0.23 | 0.40 | 0.33 | 0.35 | 0.40 |
| worst fall within a century, % of mankind lost | 6.45 |  | 5.72 | 7.36 | 10 | 3.31 | 14 |
| largest realm in a usual year, % of all land | 10 |  | 9.63 | 10 | 11 | 9.17 | 17 |
| largest realm ever, % of all land | 23 |  | 20 | 26 | 26 | 20 | 44 |
| realms, counted as if all were equally large | 14 |  | 15 | 12 | 11 | 13 | 12 |
| people nobody rules, late in the world, % | 1.05 |  | 1.13 | 0.87 | 1.12 | 1.18 | 0.00 |
| land that changes hands, % a year | 0.93 |  | 0.94 | 0.99 | 0.93 | 0.94 | 0.74 |
| mean life of a realm, years | 112 |  | 111 | 100 | 109 | 116 | 146 |
| spread of those lives against their mean | 1.18 |  | 1.16 | 1.24 | 1.22 | 1.19 | 1.24 |
| mean reign, years | 19 |  | 19 | 18 | 19 | 19 | 17 |
| monarchs who died by violence, % | 7.91 |  | 7.64 | 9.11 | 8.37 | 7.88 | 8.04 |
| mean time a house rules, years | 69 |  | 68 | 63 | 66 | 68 | 115 |
| mean war, years | 3.70 |  | 3.74 | 3.70 | 3.69 | 3.68 | 3.33 |
| time a realm of some size is at war, % | 34 |  | 35 | 35 | 32 | 34 | 32 |
| people who live where a war is fought, % | 4.09 |  | 4.27 | 4.03 | 3.81 | 4.39 | 1.80 |
| part of the war dead that fell in the deadliest tenth of wars, % | 46 |  | 45 | 47 | 53 | 47 | 49 |
| dead in wars, % of people in a century | 3.41 |  | 3.41 | 3.39 | 3.31 | 3.39 | 3.68 |
| steepness of town sizes by rank | 0.68 |  | 0.69 | 0.64 | 0.69 | 0.69 | 0.56 |
| people in towns before steam, % | 6.97 |  | 6.59 | 8.15 | 8.20 | 6.96 | 7.06 |
| people in towns long after steam, % | 41 |  | 36 | 29 | 33 | 34 | 53 |
| largest town before steam, thousands | 878 |  | 834 | 949 | 1087 | 865 | 896 |
| largest town ever, thousands | 14593 |  | 9772 | 9404 | 8123 | 11062 | 22095 |
| towns at a river or a coast, % | 60 |  | 60 | 61 | 63 | 60 | 60 |
| largest faith, % of people | 34 |  | 30 | 34 | 36 | 38 | 66 |
| faiths with more than 1% of people | 8.41 |  | 8.28 | 11 | 9.88 | 7.60 | 4.75 |
| largest people, % of all | 29 |  | 27 | 28 | 50 | 28 | 22 |
| years from writing to printing | 701 |  | 695 |  |  |  | 763 |
| years from printing to steam | 145 |  | 148 |  |  |  | 120 |
| years from steam to the atom | 229 |  | 222 |  |  |  | 257 |
| years with at least one war somewhere, % | 98 |  | 98 | 97 | 96 | 98 | 91 |
| years with a large war, one that kills a thousandth of mankind, % | 53 |  | 53 | 55 | 52 | 56 | 39 |
| large wars in a century | 12 |  | 11 | 14 | 13 | 13 | 13 |
| people whose realm is at war, near or far, % | 38 |  | 38 | 39 | 39 | 39 | 34 |
| time a realm of some size has a war on its own land, % | 26 |  | 26 | 27 | 24 | 26 | 22 |
| ruled land where a war is fought, % | 5.00 |  | 5.20 | 4.98 | 4.56 | 5.24 | 2.91 |
| great events in a century | 7.24 |  | 5.84 | 11 | 12 | 6.43 | 8.15 |
| longest time without one, years | 106 |  | 117 | 75 | 60 | 107 | 128 |
| changes of the largest realm in 1000 years | 17 |  | 17 | 19 | 17 | 18 | 14 |
| giants that fell within a century | 6.91 |  | 5.24 | 6.25 | 4.38 | 4.20 | 41 |
| large realms that nearly ended and came back | 3.06 |  | 2.72 | 3.63 | 1.88 | 1.80 | 12 |
| kinds of event, if all were equally common | 5.33 |  | 4.71 | 6.93 | 7.09 | 5.30 | 6.37 |
| lines told before within 200 years, part | 0.20 |  | 0.19 | 0.20 | 0.18 | 0.19 | 0.28 |
| how far a world is from the others of its kind | 0.16 |  | 0.15 | 0.17 | 0.23 | 0.16 | 0.20 |
