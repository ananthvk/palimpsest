// How reigns, realms, wars and towns end, in the words that other places look for. The way a ruler died is kept as a
// sentence, and proverbs, ghosts, plays and pages read it back to find out what happened. So the sentences that somebody
// reads and the patterns that read them stand here together. Whoever rewords a death looks here first.
// `tests/words.test.ts` fails when a pattern looks for a word that no sentence of the simulation holds any more.
export const END = {
  feast: 'choked at a feast',
  battle: 'fell in battle',
  heaven: 'struck down by heaven',
  leftOffice: 'left office',
  lostThrone: 'lost the throne',
  oldAge: 'old age',
  unknown: 'a cause nobody wrote down',
  /** What a town remembers of the bombs. */ lastWar: 'in the last war',
} as const;

export const drownedAt = (town: string) => `drowned crossing the river at ${town}`;

/** What a realm is remembered by when another one swallowed it. `TAKEN` reads both. */
export const conqueredBy = (name: string) => `Conquered by ${name}`;
export const absorbedInto = (name: string) => `Absorbed into ${name}`;
export const TAKEN = /^(?:Conquered by|Absorbed into) (.+)$/;

/** Reads what happened out of the way somebody died. */
export const DIED = {
  poison: /poison|mushroom/,
  murder: /murder|stabbed|throne room|cousin/,
  battle: /battle/,
  horse: /horse|mount|thrown|kicked/,
  drowned: /drown/,
  /** On the water in any way. */ water: /drown|boat|ship|ice/,
  feast: /feast/,
  /** By somebody’s hand, in secret. Such a ruler may walk. */
  secretly: /murder|poison|stabbed|strangl|mushroom|throne room|cousin/,
  /** Before their time, with something left to settle. */ violently: /murder|poison|battle|stabbed/,
  /** Nothing to be proud of, which is what plays are made of. */
  badly:
    /overthrown|murder|poison|battle|thrown|balcony|bath|stairs|mushroom|choked|supper|throne|deposed|sudden|nobody else/,
} as const;
/** Rulers who lose the chair and keep their head. Everything else a reign can end with is a death. */
export const LIVED_ON =
  /^(left office|lost the throne|overthrown|removed|deposed|driven out|put aside|was thanked)/;
