// Headings and phrases that more than one page uses. Change one here and every page follows. A heading that is also the
// name of a law is not here: pages read that from the table of laws, `RULES` in src/sim/rules/list.ts.
// No imports, so that plain node can read this file too.
export const PAGE = {
  // Headings.
  cityMap: 'City map',
  whatItWas: 'What it was',
  wholeStory: 'The whole story',
  treeOfLife: 'The tree of life',
  whereItLives: 'Where it lives',
  whereItLies: 'Where it lies',
  lawsOfWorld: 'Laws of this world',
  outsideTheLaw: 'Outside the law',
  greatQuestions: 'Great questions',
  beliefAndTruth: 'What they believe, and what is true',
  timeIsUp: 'Time is up',
  pageLost: 'This page could not be fetched',

  whatItCosts: 'What it costs',
  howTheySpeak: 'How they speak',
  inTheNews: 'In the news',
  whatCame: 'What came of it',
  theEnd: 'The end of it',
  whatIsLeft: 'What is left',
  farFromHome: 'Far from home',
  woodsLeft: 'Woods still standing',
  underGround: 'Under the ground',

  // Buttons and labels.
  tryAgain: 'Try this one again',
  keepWatching: 'Keep watching',
  searchNames: 'Search names',
  whoTellsIt: 'Who tells it',
  sandboxBegins: 'Sandbox begins',
  rivalGods: 'Rival gods',
  realEarth: 'The real Earth',
  itsStory: 'Its whole story',
  itsRealm: 'Its realm',
  theCity: 'The city',
  rainInAYear: 'Rain in a year',
  reachOfState: 'Reach of the state',

  // Phrases.
  wary: 'wary of strangers',
  aFewHundred: 'a few hundred',
  foundIn: 'Found in',
  itComesFrom: 'It comes from',
  fromElsewhere: 'From elsewhere',
  nothingSpecial: 'Nothing in particular',
  nothingToTell: 'Nothing to tell',
  raising: 'Raising mountains',
  replaying: 'Replaying history',
  yearASecond: 'one year a second',
} as const;

/** How often a thing has slipped out of the hands of those who made it. */
export const gotAway = (times: number) =>
  `It has got away from its masters ${times === 1 ? 'once' : `${times} times`}.`;
/** Magic that is lost. */
export const nobodyCan = (since?: number) => `Nobody can do it any more${since ? `, since ${since}` : ''}`;
/** The time something has been there for, up to its end if it had one. */
export const lifeSpan = (from: number, to?: number) => (to ? `Year ${from} to ${to}` : `Since year ${from}`);
