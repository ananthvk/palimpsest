# Inbox: worlds of fiction

For whoever merges this: fold it into `log.md`, `roadmap.md`, `requests.md` and `decisions.md`. Rule 7 in `AGENTS.md` names only "Our own past" as an exception. The owner allowed these worlds as a second one, so that line needs their name too.

## Middle-earth and the way to add others

**What.** A section "Fiction" on the title page, a generic way to open a world from a file of data (`src/sim/fiction/`), Middle-earth as the first, two laws of its own, and a page "About this world". See [fiction.md](../fiction.md).

**Why.** The owner wanted favourite books as playable worlds with their real names.

**How.** A pack holds the land, peoples, realms, towns, words and starting numbers. The rest is the ordinary simulation. Every hook does nothing without `cfg.fiction`. `scripts/hash.ts 500 3` gave the same nine fingerprints before and after.

**Learned.**

- A world that begins with states and writing has to begin with letters, laws and class of state in place. Otherwise the first seven years are one long revolution.
- The first version had 440 million people. A pack now says how much its fields give.
- Turning off the made up forms of rule also emptied the titles of the books that ideas are built from, and that broke a world after 296 years. Only the long run showed it. Worlds of fiction now use the ordinary ideas.
- A preview server moves to another port without a word if its port is taken. Two screenshots showed somebody else's build. Use `--strictPort`.
