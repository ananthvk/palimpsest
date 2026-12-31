# Benchmark V1

Written by `bench/run.ts`. Do not edit by hand. How it works is told in [the page about benchmarks](../README.md).

Fixed since 2026-12-31, seal `fa5c433530`. A plus after a commit means that the simulation had changes that were not committed yet.

| When (UTC) | Level | What had changed | Commit | Simulation | Score | Worst world | Change of the same seeds (95%) | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [2026-12-31 14:30](runs/2026-12-31-1430-81eaad6-normal.json) | normal | A finding of the benchmark is not a failure | 81eaad6 | `143016cbd3` | 96.5 | 92 | 0.2 (-0.3 to 0.8) | worse | Duller: giants that fell within a century, from 5.20 to 4.27. Better: fastest fifty years of growth after steam, % a year, from 0.312 to 0.594 |
| [2026-12-31 14:25](runs/2026-12-31-1425-81eaad6-normal.json) | normal | Living faiths take turns to split, vast ones lose whole regions | 81eaad6+ | `8337616933` | 96.8 | 91 | 0.5 (-0.1 to 1.2) | broken, accepted | Accepted: The town with more people than its province is a flying city that had drifted over a desert, which the judges of V1 do not know. magic 3 has a town with more people than its province, in 1280: Muytl: 40 of 0 |
| [2026-12-31 14:16](runs/2026-12-31-1416-3afd3ed-normal.json) | normal | Nobody is forgotten when a realm is absorbed | 3afd3ed | `143016cbd3` | 96.5 | 92 | 0.2 (-0.3 to 0.8) | worse | Duller: giants that fell within a century, from 5.20 to 4.27. Better: fastest fifty years of growth after steam, % a year, from 0.312 to 0.594 |
| [2026-12-31 14:04](runs/2026-12-31-1404-4dabaed-normal.json) | normal | Mankind grows after steam | 4dabaed | `f7907c6bc2` | 96.5 | 92 | 0.2 (-0.3 to 0.8) | worse | Duller: giants that fell within a century, from 5.20 to 4.27. Better: fastest fifty years of growth after steam, % a year, from 0.312 to 0.625 |
| [2026-12-31 13:32](runs/2026-12-31-1332-08ef99e-normal.json) | normal | Fields give 2.5 times as much once engines, power and made fertiliser reach them, children live once there is medicine, the sea takes four times as much dirt | 08ef99e+ | `dd83c7bb3f` | 96.4 | 92 | 0.1 (-0.6 to 0.8) | broken | fantasy 1 has believers in a faith that is gone, in 1220: Path of Umun |
| [2026-12-31 13:15](runs/2026-12-31-1315-08ef99e-deep.json) | deep | Dead towns lose their trade, and nobody crowns the dying | 08ef99e | `5a7e296837` | 96.0 | 87 |  | broken | Something runs away in earth 107, w.cities.*.fed: 45 1.5e+2 4.8e+2 1.5e+3. Something runs away in earth 110, w.pol.*.gold: 22 1.6e+2 8.0e+2 4.7e+3. magic 108 has a ruler over a hundred years old, in 1060: Osus of Leash of Acanfeis (181), 110. Something runs away in generated 107, w.pol.*.gold: 1.2e+2 6.1e+2 1.9e+3 5.6e+3. earth 202 has land that belongs to a dead realm, in 1360: Republic of Kramo |
| [2026-12-31 12:55](runs/2026-12-31-1255-c6a41f0-normal.json) | normal | Dead towns lose their trade the same year, nobody crowns the dying, very old rulers die, the sea counts its dirt as a share | c6a41f0+ | `5a7e296837` | 96.2 | 92 |  | broken, accepted | Accepted: The two rulers over a hundred were given back up to forty years by a god, which the judges of V1 do not know. magic 2 has a ruler over a hundred years old, in 640: Zikuth of Seemithish Principality (85), 118. magic 3 has a ruler over a hundred years old, in 1420: Zongnaa II of Holy State of Nomonza (196), 111 |
| [2026-12-31 12:43](runs/2026-12-31-1243-c6a41f0-normal.json) | normal | Nobody trades with a town that died this year, nobody crowns the dying | c6a41f0+ | `36204a0c08` | 96.0 | 92 |  | broken | Something runs away in earth 3, w.waste.sea: 1.4e+2 4.7e+2 1.4e+3 4.0e+3. magic 2 has a ruler over a hundred years old, in 640: Zikuth of Seemithish Principality (85), 118. magic 3 has a ruler over a hundred years old, in 1420: Zongnaa II of Holy State of Nomonza (196), 111. Something runs away in generated 4, w.waste.sea: 43 1.8e+2 6.0e+2 1.8e+3 |

## Level normal, number by number

The run of 2026-12-31 14:30 at 81eaad6, held against that of 2026-12-31 14:25 at 81eaad6. Each world by itself stands in [the file of the run](runs/2026-12-31-1430-81eaad6-normal.json).

| Mean of | All 30 worlds | Before | earth, 1500 years | magic, 1500 years | fantasy, 1500 years | generated, 1500 years |
| --- | --- | --- | --- | --- | --- | --- |
| **Score** | 96 | 97 | 96 | 94 | 98 | 97 |
| growth of mankind before steam, % a year | 0.18 | 0.17 | 0.18 | 0.19 | 0.19 | 0.17 |
| fastest fifty years of growth after steam, % a year | 0.59 | 0.51 | 0.61 | 0.63 | 0.56 | 0.47 |
| worst fall within a century, % of mankind lost | 6.28 | 5.33 | 6.15 | 6.27 | 7.57 | 5.97 |
| largest realm in a usual year, % of all land | 9.50 | 9.57 | 9.47 | 9.73 | 8.63 | 10 |
| largest realm ever, % of all land | 21 | 21 | 20 | 27 | 21 | 24 |
| realms, counted as if all were equally large | 14 | 14 | 15 | 10 | 13 | 11 |
| people nobody rules, late in the world, % | 1.10 | 1.12 | 0.92 | 1.47 | 1.44 | 1.50 |
| land that changes hands, % a year | 0.95 | 0.96 | 0.95 | 1.05 | 0.86 | 0.94 |
| mean life of a realm, years | 106 | 108 | 105 | 98 | 113 | 115 |
| spread of those lives against their mean | 1.20 | 1.19 | 1.20 | 1.30 | 1.26 | 1.06 |
| mean reign, years | 19 | 19 | 19 | 18 | 20 | 20 |
| monarchs who died by violence, % | 7.83 | 7.92 | 7.29 | 9.37 | 9.32 | 8.21 |
| mean time a house rules, years | 66 | 66 | 66 | 61 | 70 | 66 |
| mean war, years | 3.72 | 3.74 | 3.71 | 3.75 | 3.85 | 3.68 |
| time a realm of some size is at war, % | 35 | 35 | 35 | 36 | 33 | 34 |
| people who live where a war is fought, % | 4.10 | 4.33 | 4.01 | 4.51 | 4.29 | 4.11 |
| part of the war dead that fell in the deadliest tenth of wars, % | 47 | 46 | 46 | 49 | 50 | 48 |
| dead in wars, % of people in a century | 3.27 | 3.38 | 3.26 | 3.44 | 3.40 | 3.11 |
| steepness of town sizes by rank | 0.68 | 0.68 | 0.69 | 0.62 | 0.71 | 0.68 |
| people in towns before steam, % | 7.19 | 7.05 | 6.77 | 8.18 | 8.27 | 7.72 |
| people in towns long after steam, % | 35 | 33 | 35 |  |  |  |
| largest town before steam, thousands | 931 | 887 | 919 | 806 | 1082 | 973 |
| largest town ever, thousands | 17687 | 17368 | 17687 |  |  |  |
| towns at a river or a coast, % | 61 | 61 | 59 | 64 | 63 | 63 |
| largest faith, % of people | 30 | 26 | 29 | 24 | 27 | 36 |
| faiths with more than 1% of people | 9.00 | 11 | 8.75 | 12 | 10 | 7.00 |
| largest people, % of all | 30 | 29 | 26 | 39 | 30 | 45 |
| years from writing to printing | 733 | 720 | 733 |  |  |  |
| years from printing to steam | 141 | 155 | 141 |  |  |  |
| years from steam to the atom | 174 | 189 | 174 |  |  |  |
| years with at least one war somewhere, % | 97 | 98 | 98 | 96 | 94 | 97 |
| years with a large war, one that kills a thousandth of mankind, % | 52 | 54 | 50 | 58 | 60 | 54 |
| large wars in a century | 12 | 12 | 11 | 13 | 14 | 12 |
| people whose realm is at war, near or far, % | 38 | 39 | 38 | 41 | 36 | 40 |
| time a realm of some size has a war on its own land, % | 26 | 27 | 26 | 27 | 25 | 26 |
| ruled land where a war is fought, % | 5.11 | 5.24 | 5.08 | 5.27 | 4.94 | 5.28 |
| great events in a century | 7.42 | 7.55 | 6.25 | 12 | 12 | 6.15 |
| longest time without one, years | 104 | 102 | 106 | 69 | 81 | 139 |
| changes of the largest realm in 1000 years | 19 | 19 | 20 | 15 | 18 | 17 |
| giants that fell within a century | 4.27 | 5.00 | 4.65 | 3.00 | 2.67 | 4.50 |
| large realms that nearly ended and came back | 2.63 | 2.13 | 3.00 | 3.33 | 2.00 | 0.75 |
| kinds of event, if all were equally common | 5.31 | 5.22 | 4.83 | 7.03 | 7.09 | 5.13 |
| lines told before within 200 years, part | 0.20 | 0.20 | 0.20 | 0.19 | 0.19 | 0.20 |
| how far a world is from the others of its kind | 0.18 | 0.15 | 0.17 | 0.16 | 0.24 | 0.20 |

### What changed since then, seed by seed

Over 30 pairs of the same seed before and after. The true mean lies in the interval with 95% confidence. One that has zero inside may be luck. Grades go from 0 to 1, and only those that moved are listed.

| | Mean change | Median | Standard deviation | 95% interval | Worst world | Worlds that gained |
| --- | --- | --- | --- | --- | --- | --- |
| **Score** | +0.23 | +0.02 | 1.53 | −0.34 to +0.81 | −3.83 (earth 11) | 50% |
| Drama: great events in a century | +0.37 | +0.20 | 0.58 | +0.15 to +0.59 | −0.47 (magic 2) | 67% |
| Drama: longest time without one, years | +0.30 | +0.00 | 1.21 | −0.15 to +0.75 | +0.00 (earth 1) | 7% |
| Drama: changes of the largest realm in 1000 years | +0.53 | +0.33 | 2.82 | −0.52 to +1.59 | −7.33 (magic 1) | 50% |
| Drama: large realms that nearly ended and came back | +0.60 | +0.00 | 1.48 | +0.05 to +1.15 | −2.00 (earth 7) | 40% |
| Drama: giants that fell within a century | −0.93 | −1.00 | 1.60 | −1.53 to −0.34 | −7.00 (magic 1) | 10% |
| Drama: kinds of event, if all were equally common | +0.04 | +0.01 | 0.11 | −0.00 to +0.08 | −0.16 (fantasy 3) | 53% |
| Drama: lines told before within 200 years, part | +0.00 | −0.00 | 0.01 | −0.00 to +0.00 | −0.01 (earth 14) | 40% |
| Drama: how far a world is from the others of its kind | +0.01 | +0.01 | 0.01 | +0.01 to +0.02 | −0.00 (earth 10) | 97% |
| Grade: growth of mankind before steam, % a year | −0.02 | +0.00 | 0.06 | −0.04 to +0.01 | −0.30 (magic 1) | 30% |
| Grade: fastest fifty years of growth after steam, % a year | +0.25 | +0.34 | 0.17 | +0.09 to +0.41 | +0.01 (earth 2) | 100% |
| Grade: worst fall within a century, % of mankind lost | −0.03 | +0.00 | 0.22 | −0.11 to +0.05 | −0.80 (earth 11) | 10% |
| Grade: largest faith, % of people | +0.01 | +0.00 | 0.06 | −0.01 to +0.03 | +0.00 (earth 1) | 3% |
| Grade: years from printing to steam | −0.03 | +0.00 | 0.12 | −0.10 to +0.04 | −0.46 (earth 14) | 0% |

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
