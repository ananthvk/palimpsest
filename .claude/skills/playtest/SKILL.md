---
name: playtest
description: Look at Elsewhen in a real browser and take screenshots, at desktop and phone size. Use after any change to the map, panels or styles, and before saying that something looks right.
---

# Playtest

1. `npx vite build`, then keep `npx vite preview --port 4173` running in the background. It serves the newest build.
2. `node scripts/look.mjs <mode> <year> <out.png> [phone] [zoom]` opens a world, runs it to a year and takes a picture. Example: `node scripts/look.mjs sandbox 900 .shots/a.png phone 12`. It prints page errors.
3. Read the picture. Look for text on top of text, things cut off at the edge, unreadable colours, and anything that would confuse a first-time player.
4. Check both sizes. Most players will be on a phone.
5. For Pantheon through its real buttons: `node scripts/play.mjs http://localhost:4173 .shots 90`.

Graphics run in software here, so animations are slow. Wait, do not assume that a flight has finished. What cannot be tested this way: sound, real touch, and speed on a real phone. Say so.
