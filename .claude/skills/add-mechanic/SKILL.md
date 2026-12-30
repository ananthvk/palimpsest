---
name: add-mechanic
description: Add or change a rule in the Elsewhen simulation (src/sim) without breaking replays, saves or balance. Use for new techs, events, laws, powers, disasters, resources or world types.
---

# Add a mechanic

1. **Find the cause first.** Write one sentence: "X happens where Y is high and Z is low." If the sentence has a date or a chosen realm in it, think again.
2. **Put it where its kind lives.** See the table in `handbook/architecture.md`. If it is new, give it a file or folder of its own, an entry in `src/sim/rules/list.ts` and a line in `YEAR` in `src/sim/step.ts`, and mind the order of the year. Every number a player might want to turn goes into `nums` of that entry and is read with `num(w, 'key.name')`. Then run `npx tsx scripts/laws-page.ts`.
3. **State goes on `w`.** Plain objects, arrays and typed arrays only. Check `src/sim/snapshot.ts`: optional state must thaw when it is missing.
4. **Deterministic only.** `rng.ts` for chance, `dmath.ts` for maths, `sq()` for squares. Loop over cells in index order.
5. **Find its bound.** What stops it from growing for ever? A cost that grows faster, or something that runs out.
6. **Tell the player.** An `ev` with several truthful lines through `fresh`, or `woven` when it happens often. If it ends realms or starts wars, note its share with `because` (`src/sim/reasons/`). Make it visible on the map, and explain it in the panel of whatever it touches.
7. **Give the player a lever.** Which power helps, or makes it worse?
8. **Measure.** `npm test`, `npx tsx scripts/fuzz.ts 100 2 1200`, `npx tsx scripts/stability.ts 1 2 1200`, `npx tsx scripts/laws-cost.ts 1 1000 40`, `scripts/history.ts` on two seeds (read it), and `scripts/shape.ts` if it touches realms. If Pantheon is affected, run the bots.
9. **Record.** An entry in `handbook/log.md`, the page it changes, and `handbook/lessons.md` if something surprised you.
