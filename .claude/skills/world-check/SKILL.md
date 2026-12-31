---
name: world-check
description: Check that Elsewhen's histories are still dramatic, varied and balanced after a simulation change. Use before pushing changes in src/sim.
---

# World check

Run each with two or three seeds, and compare with the same command on the commit before (`git stash` or a worktree).

- `npm run score -- 1-4 3000 earth --save /tmp/before.json` before the change, and the same with `--against /tmp/before.json` after it. One number for each world, and what pulls it down. Read `handbook/scoring.md`. Do this before reading any history.
- `npx tsx scripts/stability.ts 1 2 1200`: Many worlds side by side, and it prints only what is out of range.
- `npx tsx scripts/shape.ts 5 2000 continents`: largest empires should rise and fall, not freeze.
- `npx tsx scripts/ages.ts 1,2,3 3000`: when each age arrives, and how far apart leaders and laggards are.
- `npx tsx scripts/history.ts 42 2000 | tail -150`: read it. Look for repeats, contradictions, and quiet stretches.
- `npx tsx scripts/fuzz.ts 200 2 1200`: must be clean.
- `npx tsx scripts/pantheon.ts passive 1,2,3` must lose, `smart+` must win around years 530 to 1000. `WISE=1` gives them bred rivals: `smart+` should need until about 740 to 1340, and `smart`, which ignores prayers, should lose more often than not.
- `npx tsx scripts/worth.ts 1,2,3 8`: worship won per point of power for each miracle. Noise is large, so run twelve seeds before believing a small gap.
- `npx tsx scripts/playtest.ts passive 1,2,3` should end by chapter 3 or 4, `smart` should reach 5 to 7.

Report numbers before and after. If one seed looks odd, try three more before changing anything.
