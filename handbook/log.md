# Log

Newest first. What changed, why, what was learned. Older work is in `git log`, whose messages say what each step added.

## Sidebar of world events, and an interface pass
`Events.tsx` shows level 3 events newest first, grouped by age, with a sign for each kind. There are about 5 to 9 such events a century, which is a good pace for a list. While it is open the pop-up notes show one at a time. Hover styles now need a real pointer, controls answer a press, entrances use `@starting-style`, phone inputs are 16px so the page does not zoom.

## Handbook, AGENTS.md, skills and a check
So that anyone, or any agent, can carry on from a clone.

## 42c70be Towns and travellers as pictures
Feedback from the first phone test: towns looked like black dots. `folk.ts` draws six ages of town in four sizes, and what moves on roads and sea. Soldiers stand under banners when zoomed in. Learned: too many icons at once is worse than dots, so towns that would overlap a bigger one shrink to a dot.

## 5a32dca Borders while dragging
See lessons, Drawing. Median frame in software rendering went to 17 ms at phone size.
