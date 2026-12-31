// The news about soldiers for hire, in parts for `woven`. Names of companies come with their article.
type Parts = string[][];
/** The Long Road marches, the Red Spears march. */
/** Some companies are one and some are many: the Red Company buries, the Red Spears bury. */
export const does = (co: string, one: string, many: string) => `${co} ${/s$/.test(co) ? many : one}`;

export const formed = (co: string, captain: string, manner: string, realm: string, war: string): Parts => [
  [
    `${war} is over, and ${realm} has no money left for those who fought it`,
    `The army of ${realm} is sent home after ${war} and is told that the wages will follow`,
    `After ${war} a paymaster of ${realm} opens an empty chest in front of his soldiers`,
    `Peace after ${war} costs some thousands in ${realm} their living`,
  ],
  [
    `. Those who stay together call themselves ${co}. Their captain is ${captain}, ${manner}`,
    `. ${captain}, ${manner}, asks who would like to go on. They are ${co} now`,
    `. ${captain}, ${manner}, leads some of them away under a flag made from a shirt. It is ${co}`,
  ],
];
export const hired = (co: string, captain: string, realm: string, foe: string): Parts => [
  [
    `${realm} hires ${co} against ${foe}`,
    `${co} will fight ${foe} for ${realm}`,
    `${captain} signs for ${co}. Until further notice they hate ${foe}, on behalf of ${realm}`,
    `${realm} cannot win against ${foe} alone, and sends for ${co}`,
  ],
  [
    '. The contract has several pages about horses',
    '. Half of it is paid in advance, and counted aloud',
    '. The local soldiers ask what the strangers earn, and wish they had not',
    '. There is a paragraph about rain',
    '. They bring their own cook, who is also in the contract',
    '. Whoever is left at the end gets the rest of the money',
    '. They want to see the pay chest first, and then the enemy',
    '',
    '',
  ],
];
export const turned = (co: string, captain: string, old: string, now: string): Parts => [
  [
    `At noon the flag of ${old} comes down over the tents of ${co}, and that of ${now} goes up`,
    `${old} has not paid ${co}, and ${now} has`,
    `${captain} marches ${co} over to ${now}, with drums, in good order`,
    `In the morning ${does(co, 'is', 'are')} on the other side. ${now} made a better offer than ${old}`,
  ],
  [
    '. The trenches are the same, only the other way round',
    '. They leave a polite letter and the bill',
    '. It is the first thing in this war that surprises nobody',
    '. They know where all the gates are',
  ],
];
export const mutiny = (co: string, town: string, owed: string): Parts => [
  [
    owed ? `${owed} has not paid ${co} for years. They take it out of ${town}` : `${does(co, 'has', 'have')} no work and no bread, and there is ${town}`,
    owed ? `${does(co, 'sends', 'send')} ${owed} a last letter, and then the drums are heard in ${town}` : `${does(co, 'camps', 'camp')} outside ${town}, and there is a price for leaving`,
    owed ? `The wages ${owed} owes to ${co} are collected in ${town}, house by house` : `${town} opens its gate to ${co}, who say that they are only passing through`,
  ],
  [
    '. It takes three days',
    '. They make a list of what they take, and leave a copy',
    '. Even the bells are weighed',
    '. The temple silver goes first, then the pots',
    '. Afterwards they are paid up, and the town is not a town for a while',
  ],
];
export const bloodless = (one: string, other: string, a: string, b: string): Parts => [
  [
    `${one}, for ${a}, meets ${other}, for ${b}. They manoeuvre from morning until evening`,
    `A great battle between ${a} and ${b} is fought by ${one} and ${other}`,
    `${one} and ${other} are both paid to win, by ${a} and by ${b}`,
  ],
  [
    '. One man falls off a horse, and is helped back on',
    '. Both captains report a victory, and split the difference',
    '. Nobody is killed. They have worked together before, and will again',
    '. At dusk they swap prisoners and recipes',
  ],
];
export const seized = (co: string, captain: string, old: string, realm: string): Parts => [
  [
    `${old} has not paid ${co}, who are guarding the palace of ${realm}`,
    `${captain} of ${co} asks ${old} for the wages one last time, and looks round the throne room of ${realm}`,
    `There is one army in the capital of ${realm}, ${co}, and nobody has paid it for a while`,
  ],
  [
    `. By evening ${captain} rules, and the debt is settled`,
    `. ${captain} takes the crown instead, as security`,
    `. In the morning the guards are the same, and ${captain} is sitting where ${old} sat`,
  ],
];
export const paidWithTown = (co: string, realm: string, town: string): Parts => [
  [
    `${realm} has no coins for ${co}, and gives them the land round ${town}`,
    `${co} is paid in fields near ${town}, because ${realm} has nothing else`,
  ],
  [
    '. Those who were ploughing them are told on the same day',
    '. The captain is buying a hat for the temple by spring',
    '. The spears are good for beans',
  ],
];
export const putDown = (co: string, captain: string, realm: string): Parts => [
  [
    `${realm} surrounds ${co} and asks for the weapons`,
    `${does(co, 'has', 'have')} robbed one road too many. The army of ${realm} finds the camp`,
    `${realm} invites the officers of ${co} to dinner, and nobody comes back from it`,
  ],
  [`. ${captain} is the last to give up the sword`, '. The flag hangs in a stable now', '. Some of them join the army that beat them'],
];
export const settled = (co: string, town: string): Parts => [
  [
    `Nobody hires ${co} any more. They hang up their boots near ${town}`,
    `${co} came to ${town} for one winter, and then there are weddings`,
  ],
  ['. The inn gets louder', '. Their stories grow every year, and so do the enemies in them', '. One of them turns out to bake'],
];
export const newCaptain = (co: string, old: string, now: string, manner: string): Parts => [
  [`${old}, captain of ${co}, is dead`, `${old} of ${co} is buried with a drum and without a priest`, `${old} led ${co}, and does not any more`],
  [`. They vote by standing behind people, and most of them stand behind ${now}, ${manner}`, `. ${now}, ${manner}, gets the hat`, `. ${now} takes over, ${manner}`],
];
