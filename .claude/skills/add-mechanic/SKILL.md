---
name: add-mechanic
description: Add or change a rule in the Elsewhen simulation (src/sim) without breaking replays, saves or balance. Use for new techs, events, laws, powers, disasters, resources or world types.
---

# Add a mechanic

1. **Find the cause first.** Write one sentence: "X happens where Y is high and Z is low." If the sentence has a date or a chosen realm in it, think again.
2. **Put it where its kind lives.** See the table in `handbook/architecture.md`. Call it from `step.ts` if it is new, and mind the order of the year.
3. **State goes on `w`.** Plain objects, arrays and typed arrays only. Check `src/sim/snapshot.ts`: optional state must thaw when it is missing.
4. **Deterministic only.** `rng.ts` for chance, `dmath.ts` for maths, `sq()` for squares. Loop over cells in index order.
5. **Tell the player.** An `ev` with several truthful lines through `fresh`. Make it visible on the map, and explain it in the panel of whatever it touches.
6. **Give the player a lever.** Which power helps, or makes it worse?
7. **Measure.** `npm test`, `npx tsx scripts/fuzz.ts 100 2 1200`, `scripts/history.ts` on two seeds (read it), and `scripts/shape.ts` if it touches realms. If Pantheon is affected, run the bots.
8. **Record.** `handbook/log.md`, the page it changes, and `handbook/lessons.md` if something surprised you.
