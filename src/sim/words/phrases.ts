// Turns of phrase that more than one law uses. A sentence that only one law says stays with that law, in its own file or
// in the `told.ts` beside it, because there one sees what is true when it is said.
// Changing the words here is safe. Adding or taking away a choice in a list somewhere else moves the dice of every world.
export const houseOf = (name: string) => `House of ${name}`;
export const landOf = (what: string) => `Land of ${what}`;
export const churchOf = (god: string) => `Church of ${god}`;
export const nameOf = (what: string) => `The name of ${what}`;
export const nameMeans = (gloss: string) => `The name means ${gloss}`;
export const preachedBy = (who: string, year: number) => `Preached by ${who} in year ${year}`;
export const firstWordsOf = (faith: string) => `the first words of ${faith}`;
export const teachingOf = (faith: string, tenet: string) =>
  `it is a teaching of ${faith} that ${tenet[0].toLowerCase()}${tenet.slice(1)}`;
export const amongFirst = (folk: string) => `One of the first peoples of the ${folk}`;
export const whatBecameOf = (who: string) => `what became of ${who}`;
export const neverPaid = (year: number) => `what happened in ${year} was never paid for`;
export const cameUp = (years: number) => `Came up out of the ground after ${years} years`;
export const newRule = (why: string, rule: string) =>
  `${why}. A new rule: ${rule[0].toLowerCase()}${rule.slice(1)}`;
export const metInField = (who: string) => `Met ${who} on the field. Nobody was hurt`;

export const keptBecause = (why: string) => `It is kept because ${why}`;
/** How told lines go on after what happened, about a new band, house or movement. */
export const beginningOf = (what: string) => `. It is the beginning of ${what}`;

export const PHRASE = {
  ownName: 'Its own name, as well as they can say it',
  oldestTemples: 'chosen by the oldest temples',
  sameBed: 'grew up in the same bed',
  quarrelsAside: 'Old quarrels between members are put away while it lasts',
  outsideMonths: 'the days outside the months',
  sameDay: 'the same day',
  sunrise: 'where the sun comes up',
  sunset: 'where the sun goes down',
  south: 'in the south',
  north: 'in the north',
  sharpPoint: 'a sharp point, with soot rubbed in after',
  splitPen: 'a split pen',
  halves: 'Halves of one self',
  sinceSmall: 'known since they were small',
  allKnown: 'everyone still knows everyone',
  burnsRest: 'burns what it cannot carry',
  throughWalls: 'walks through walls that were built without its leave',
  huntsTalkedAbout: 'hunts only those who are being talked about',
  shadows: 'pulls down whatever casts a shadow',
  callsNames: 'calls travellers by name from the reeds',
  asksRiddles: 'sits on roads and asks for the answer to a question',
  plantsTrees: 'Plants trees it means to sit under',
  trustsStone: 'Trusts stone, contracts and beards, in that order',
  settlesByNoon: 'Settles by noon what others would take to court',
  keepsPromises: 'Remembers every promise, including yours',
  inItsSleep: 'dissolved in its sleep',
  froze: 'froze and was dropped',
  priceOfBread: 'the price of bread',
  whoGetsWater: 'who gets the water',
  whoseTown: 'who the town belongs to',
  taxes: 'the taxes',
} as const;
