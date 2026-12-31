// Sentences about gods and bombs that the page listens for: the legend of a god is made of them, and a few have a sound of
// their own. The law that says one and the page that waits for it read the same words from here.
export const SIGN = {
  strike: 'The gods strike as one',
  darkens: 'The sky darkens',
  prayer: 'A prayer reaches',
  star: 'A star falls on',
  mountain: 'A mountain wakes',
  temple: 'In one night the',
  won: 'Three in five of all people',
  closes: 'The age of gods closes',
  silos: 'empty their silos',
  until: 'Until you fall below',
  eclipse: 'The sun went out over',
} as const;

/** A god turns the followers of a faith against a realm. */
export const callsToFall = (faith: string, realm: string) => `${faith} calls for ${realm} to fall`;
/** The great deeds of a god, as they stand in the chronicle. */
export const GRAND = new RegExp(`${SIGN.temple}| calls for .* to fall|${SIGN.star}|${SIGN.mountain}`);
