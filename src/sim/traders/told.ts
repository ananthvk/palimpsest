// The news about houses of trade, in parts for `woven`. A house is a "they".
import { beginningOf } from '../words/phrases';
type Parts = string[][];

export const founded = (house: string, head: string, town: string, deals: string): Parts => [
  [
    `${head} of ${town} sells ${deals}, and then other people’s ${deals}, and then only the paper that says who owns it`,
    `A new sign goes up in ${town}: ${house}, ${deals}`,
    `${head} of ${town} lends a neighbour money for ${deals}, and it comes back with a little on top`,
    `In ${town} ${head} writes down in one book what comes in and what goes out. Nobody in the street has done that before`,
  ],
  [
    `. ${house} open for business`,
    beginningOf(house),
    `. The neighbours think that ${house} will not last the winter`,
    `. They are ${house}`,
  ],
];
export const lent = (house: string, ruler: string, realm: string, war: boolean): Parts => [
  [
    `${ruler} of ${realm} borrows from ${house}`,
    `${house} lend ${ruler} of ${realm} what is needed`,
    `The chest of ${realm} is empty. ${ruler} has ${house} to dinner, and is charming`,
    `${ruler} of ${realm} signs a paper of ${house} without reading it`,
  ],
  [
    war ? '. The war can go on' : '. The palace guard is paid again',
    '. The toll of two bridges is the security',
    '. The crown jewels move to a cellar, for safety',
    '. The first page says what happens if it is not paid back. It is the longest',
    '. They are called friends of the realm now',
  ],
];
export const refused = (house: string, ruler: string, realm: string, holy: boolean): Parts => [
  [
    `${ruler} of ${realm} will not pay ${house} back`,
    `${ruler} of ${realm} finds a mistake in the papers of ${house}, and it is the debt`,
    `${house} send ${ruler} of ${realm} a last reminder, and it comes back unopened`,
    holy
      ? `${ruler} of ${realm} has read again what the faith says about interest, and owes ${house} nothing`
      : `${ruler} of ${realm} explains to ${house} that kings do not have debts, only friends`,
  ],
  [
    '. In the markets this is noticed',
    '. The next loan will be dearer, for everybody',
    '. The clerk who brought the bill is asked to leave the country',
    '. It is the cheapest victory of the year',
  ],
];
export const broke = (house: string, head: string, town: string, offices: number): Parts => [
  [
    `The doors of ${house} in ${town} stay shut one morning`,
    `${house} cannot pay. It is known in ${town} by breakfast`,
    `Too many kings owe ${house} too much, and one morning it is over`,
  ],
  [
    offices > 1 ? `. By the end of the month it is the same in ${offices} towns` : '. The street is full of people with papers',
    '. Widows, soldiers and two temples had their savings there',
    `. ${head} is seen on the road with one bag`,
    '. The paper they signed is used to light stoves',
  ],
];
export const seizedHouse = (house: string, head: string, ruler: string, realm: string): Parts => [
  [
    `${ruler} of ${realm} has ${house} arrested on one night, down to the clerks`,
    `${ruler} of ${realm} discovers that ${house} are enemies of the faith, the realm and good manners`,
    `Soldiers of ${realm} knock at every door of ${house} at the same hour`,
  ],
  [
    '. What was in the cellars belongs to the crown now',
    `. ${head} is asked where the rest is`,
    '. The debt of the crown is burned in the same fire as the books',
    '. The charges are read out for an afternoon, and none of them is about money',
  ],
];
export const boughtCrown = (house: string, head: string, old: string, realm: string, deals: string): Parts => [
  [
    `Half of ${realm} owes money to ${house}, and so did ${old}`,
    `${house} have paid for the walls, the soldiers and the last three feasts of ${realm}`,
    `${old} of ${realm} is offered a pension by ${house}, and takes it`,
  ],
  [
    `. ${head} rules it now, which only makes it official`,
    `. ${head} moves into the palace and keeps the account books on the throne`,
    `. ${head}, who began with ${deals}, is given a crown and asks what it weighs`,
  ],
];
export const crazed = (house: string, town: string, deals: string): Parts => [
  [
    `In ${town} people buy ${deals} that does not exist yet, and sell it on before lunch`,
    `The price of ${deals} in ${town} doubles, and doubles, and one morning nobody comes`,
    `A barber in ${town} gives advice about ${deals}. It is good advice until autumn`,
  ],
  [
    `. ${house} are left with most of it`,
    `. ${house} bought last`,
    `. ${house} have a warehouse full, and a very quiet office`,
  ],
];
