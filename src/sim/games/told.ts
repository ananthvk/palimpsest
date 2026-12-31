// How games are talked about in the chronicle, in parts for `woven`.
export const madeUp = (people: string, near: string, game: string, what: string): string[][] => [
  [
    `The ${people} have a game now, ${game}`,
    `Near ${near} the ${people} begin to play ${game}`,
    `Evenings are long near ${near}, and the ${people} make up ${game}`,
    `Somebody among the ${people} says that it cannot be done, and that is how ${game} starts`,
  ],
  [`: ${what}`],
  [
    '. The first quarrel about the rules is on the same day',
    '. The old say that they played it better',
    '. Two villages stop speaking to each other, and arrange to meet again next week',
    '. No use for it has been found',
  ],
];
export const itSpreads = (people: string, from: string, old: string, now: string, bent: string): string[][] => [
  [
    `The ${people} have watched the ${from} play ${old}`,
    `Traders bring ${old} from the ${from} to the ${people}`,
    `The ${people} pick up ${old} from the ${from}`,
  ],
  now ? [`, and call it ${now}`, `. Here it is ${now}`] : [', and keep the name', '. The name is all that stays the same'],
  [`. ${bent}`],
];
export const heldThere = (town: string, game: string, who: string, realm: string, came: number): string[][] => [
  [
    `${came} realms play ${game} in ${town}`,
    `${town} is full for the week. ${came} realms have come for ${game}`,
    `The field at ${town} is raked, and ${came} realms walk onto it for ${game}`,
    `${game} is played in ${town} again, before ${came} realms and everybody’s cousins`,
  ],
  [
    `. ${who} of ${realm} wins`,
    `. ${who} wins it for ${realm}, and will never pay for a drink again`,
    `. The prize goes to ${who} of ${realm}, who had come on foot`,
    `. ${who} of ${realm} takes the prize. Children are named after it`,
    `. ${who} of ${realm} wins, in the last light, by almost nothing`,
  ],
];
