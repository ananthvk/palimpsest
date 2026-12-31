# Where the words live

A text that is written down twice gets changed once. So **every sentence of the game stands in one place**, and `tests/words.test.ts` fails when a text of four words or more stands in two.

| What | Where |
| --- | --- |
| Buttons and labels, also those the browser scripts press | `src/words/screen.ts` |
| Headings and phrases that several pages use | `src/words/pages.ts` |
| Turns of phrase that several laws use, with a value in them or without | `src/sim/words/phrases.ts` |
| How reigns, realms and lives end, with the patterns that read it back | `src/sim/words/endings.ts` |
| What gods and bombs say that a page listens for | `src/sim/words/signs.ts` |
| Refusals, when a wish of the player cannot be granted | `src/sim/words/answers.ts` |
| Headings that the lists of laws are sorted under | `src/sim/words/groups.ts` |
| Names that a table and a drawing or a page have to agree on | `src/sim/words/names.ts` |
| Lengths of time | `src/sim/words/time.ts` |
| Names and descriptions of laws, techs, powers and other tables | the table itself. A page reads `RULES.traders.name` and does not write "Houses of trade" again |
| What one law tells | beside that law, in its file or its `told.ts` |
| What tests and scripts share: the worlds they start, the check for holes in a text | `scripts/setup.ts` |
| Opening Chrome and starting a world in it | `scripts/browser.mjs` |

There are about 12,600 texts. Most are said by one law, and there one sees what has to be true when they are said, so they stay there. One folder with all of them would only move each text away from its reason.

`src/sim` imports nothing outside itself, which is why its words are in `src/sim/words` and not in `src/words`. Pages may read both.

## Rules

- **Never compare with a sentence written out by hand.** `r.how === 'drowned crossing a river'` stopped being true when the sentence got the name of a town, and a proverb was never heard again. Read a constant or a pattern from `endings.ts` or `signs.ts`, or better, keep a key beside the sentence.
- **Tests check ids, kinds and shapes,** not wording. If one has to look for a word, it imports it.
- **Changing words is safe, changing lists is not.** The number and order of the choices in a list move the dice of every world. `npx tsx scripts/hash.ts 500 3` shows whether they moved. It also reads the chronicle, so a reworded line changes the fingerprint too, and that is fine.
- The worlds from books and our own past are left out of the test. Each is a book of its own.

## Tools

- `npx tsx scripts/said-twice.ts [least words]` lists what is written twice.
- `npx tsx scripts/move-text.ts moves.json` replaces a text everywhere by a name from a file of words, imports included.
