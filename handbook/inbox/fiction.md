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

## Lord of the Mysteries

**What.** The second pack, with churches and gods on the first day, and the law of the paths.

**Why.** The owner asked for beyonders, sequences, gods and the countries of the book.

**How.** Gods of a pack now sit in the ordinary sky (`gods.ts`), so prayers, wars in heaven and the page of gods work for them. The paths keep a fixed amount of power each. `before.ts` runs three laws for eighty years before the first day.

**Learned.**

- An old world is full of firsts that should have happened long ago: the first coin, the first calendar, the first law. Running the usual laws in advance is better than faking their results.
- Law years below zero break `year % n === 3`. JavaScript keeps the sign.
- Faiths with proper names must not merge. The joined names were nonsense.
- One amount that is only moved about gave rarity, hunts, vacant thrones and dangerous leftovers, without a rule for any of them.

## Omniscient Reader's Viewpoint

**What.** The third pack, with constellations, nebulas, scenarios and incarnations.

**Why.** The owner asked for the gods of that book, their companies and its system.

**How.** The constellations are ordinary gods with a second account beside them: coins, story, probability and the person they back. Their miracles are the ones gods always had, and the law reads the list of them and sends the bill.

**Learned.**

- With a low price nobody ever ran out of probability, and with a high one everybody was silent all the time. It is worth watching how often a limit is met before trusting it.
- A person whose god was gone was still listed as backed by it. Whatever points at a god has to be cleared when the god falls.
- Rulers from a pack had no children, so the first throne fell empty in year 2 and the country broke in half. They have heirs now.

**Still open.** Player powers of their own, such as opening a scenario or pouring a potion. Names for the middle rungs of the 22 paths. A map of the scenarios that are running.
