// How the news of people who run is told, in parts for `woven`.
type Parts = string[][];
const count = (n: number) => n.toLocaleString('en');

export const arrived = (n: number, from: string, to: string, why: string): Parts => [
  [
    `About ${count(n)} people reach ${to} on foot. They left ${from} ${why}`,
    `${to} wakes up to ${count(n)} strangers at the gate. They left ${from} ${why}`,
    `The road from ${from} is full. They left ${why}, and about ${count(n)} get as far as ${to}`,
    `About ${count(n)} people of ${from} left ${why}. ${to} counts them twice, because of the children`,
    `First a few, with good luggage. Then about ${count(n)}, with none. They left ${from} ${why}, and ${to} is as far as it goes`,
    `A line of people comes over the hill towards ${to}, and does not end until evening. About ${count(n)}, from ${from}. They left ${why}`,
    `${to} has about ${count(n)} guests. They left ${from} ${why}, and are asked about it so often that one of them does all the telling`,
    `“Only for a week,” they say in ${to}, about ${count(n)} of them. They left ${from} ${why}`,
    `They left ${from} ${why}, with what fits on a cart. About ${count(n)} of them are in ${to} now`,
  ],
  [
    '. The first night they sleep in the market',
    '. Somebody has brought a door, and nothing to put it in',
    '. The price of a room doubles, and so does that of bread',
    '. The well has to be drawn by turns',
    '. An innkeeper takes in eleven of them and will hear no more about it',
    '. Children learn each other’s swear words by noon',
    '. A goat has come the whole way too, and is the calmest of them',
    '. The bakers work through the night, and not all of them send a bill',
    '. They say that it is only until spring',
    '. A field outside the wall fills up with tents',
    '',
  ],
];
export const turnedAway = (town: string, from: string): Parts => [
  [
    `${town} shuts its gates to the people of ${from}`,
    `The people of ${from} are told at ${town} that there is no room`,
    `${town} has room for armies, but not for the people of ${from}`,
    `The people of ${from} stand before ${town} for three days. The gate has never been so well guarded`,
    `At ${town} a clerk explains to the people of ${from} which paper they are missing`,
  ],
  ['. They walk on', '. Some bread is thrown from the wall, and they walk on', '. It rains, and they walk on'],
];
export const taught = (quarter: string, town: string, what: string): Parts => [
  [
    `In ${quarter} they have known ${what} for generations. Now ${town} knows it too`,
    `${town} learns ${what} from ${quarter}, where nobody knew that it was a secret`,
    `Somebody in ${town} looks over a wall into ${quarter} and sees ${what}`,
    `A master in ${quarter} takes on a pupil from the other side of the street, and ${town} has ${what}`,
  ],
  ['', '. The strangers are suddenly less strange', '. Rents in that quarter go up', '. They are invited to dinner, some of them'],
];
export const drivenOut = (quarter: string, town: string, to: string, times: number): Parts => [
  [
    `${town} drives out the people of ${quarter}`,
    `The people of ${quarter} have three days to leave ${town}`,
    `A bad year in ${town} has to be somebody’s fault, and ${quarter} is emptied`,
    `Stones first, then a decree: ${quarter} in ${town} stands empty`,
  ],
  [`. Most of them reach ${to}`, `. They go to ${to}`, `. ${to} takes them in`],
  times > 1
    ? [`. It is the ${['', '', 'second', 'third', 'fourth', 'fifth'][times] ?? 'latest'} town that they have been told to leave`]
    : ['. The houses find new owners by evening', '. Nobody in the town can mend a clock afterwards, or a tooth', '. The debts owed to them are forgotten the same day'],
];
export const wentHome = (home: string, town: string, years: number): Parts => [
  [
    `After ${years} years in ${town} many of the people of ${home} go home`,
    `Carts come back to ${home} from ${town} after ${years} years`,
    `It is quiet in ${home} again, and those who sat in ${town} for ${years} years pack up`,
  ],
  [
    '. Somebody else is living in the house, and is polite about it',
    '. The children have never seen the place, and say that it is small',
    '. The dog is not the same dog',
    '. They argue about where the well was',
    '. They bring back a dish, two songs and a way of swearing',
    '. The fields have to be asked back from the nettles',
    '. The first winter they compare everything',
    '. Half of them miss the other town by winter',
  ],
];
export const keepsKey = (quarter: string, town: string, home: string, people: string): Parts => [
  [
    `Nobody in ${quarter} in ${town} has ever seen ${home}`,
    `Everybody who walked from ${home} to ${town} is dead by now`,
    `The last one in ${town} who had seen ${home} is buried in ${quarter}`,
    `In ${quarter} in ${town} children draw ${home}, larger than it can have been`,
    `The ${people} of ${quarter} have been in ${town} for longer than some of its walls`,
  ],
  [
    '. The keys to the old houses are still handed down',
    '. They still say “at home”, and mean the other one',
    '. At table the old streets are named one after another, for the children',
    '. They marry each other, write to cousins in other towns, and do good business with them',
  ],
];
export const melted = (quarter: string, town: string, home: string): Parts => [
  [
    `${quarter} is only the name of a street in ${town} now`,
    `In ${town} nobody can say any more who was from ${home}`,
    `Somebody in ${town} asks why the street is called ${quarter}, and there is nobody to ask`,
    `${quarter} in ${town} is full of people from everywhere, and none of them is from ${home}`,
    `The last sign in ${quarter} that only people from ${home} could read is painted over`,
    `The grandchildren of ${quarter} are from ${town}, and say so`,
  ],
  ['', '', '. The food has stayed', '. One song is left, and everybody sings it wrong', '. A family name here and there sounds a little odd', '. One word of theirs is in every mouth in the market', '. The old women still cut the bread the other way'],
];
export const sentBack = (quarter: string, town: string, home: string, years: number): Parts => [
  [
    `After ${years} years ${town} tells the people of ${quarter} to go back to ${home}`,
    `${quarter} in ${town} is emptied, and its people are marched to the road for ${home}`,
    `${town} has had enough of ${quarter}. There is a decree, and a date`,
  ],
  [
    `. In ${home} they are called the foreigners`,
    `. ${home} is not as they told it to the children`,
    `. In ${home} somebody remembers them, and somebody else has their field`,
  ],
];
