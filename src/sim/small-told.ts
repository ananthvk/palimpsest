// Small news that comes round often, told in parts so that the chronicle does not repeat itself. Each function returns the
// parts for `woven`: one is picked from every list. Nothing here may claim more than the event that calls it knows.

/** Ships that did not arrive. `many` is "3 ships" or "One ship". */
export const lostAtSea = (many: string, one: boolean, a: string, b: string): string[][] => [
  [
    `${many} from ${a} to ${b} ${one ? 'sails' : 'sail'} into bad weather`,
    `A storm sits down on the lane between ${a} and ${b}, and ${many.toLowerCase()} ${one ? 'is' : 'are'} under it`,
    `${many} out of ${a} ${one ? 'is' : 'are'} expected in ${b}, and then ${one ? 'is' : 'are'} not`,
    `Between ${a} and ${b} the sea closes over ${many.toLowerCase()}`,
    `${many} from ${a} ${one ? 'leaves' : 'leave'} for ${b} on a fine morning, which does not last`,
    `The lane from ${a} to ${b} takes ${many.toLowerCase()} this year`,
  ],
  [
    '. Only the cargo arrives, over several months, on the beach',
    '. The women on the quay count the sails coming home, and count again',
    '. A lamp is left burning in the harbour for longer than there is a reason to',
    '. The price of rope goes up, and so does that of sailors',
    '. Those who stayed ashore that week with a bad stomach are bought drinks',
    '. In the harbour they say that the wind had been wrong all day. They say it every time',
    '. The merchants call it a loss, and have a column for it',
    '. Somebody will find a barrel one day, and wonder',
  ],
];
/** Printing fixes the shapes of the letters. */
export const lettersCast = (people: string): string[][] => [
  [
    `Printers among the ${people} cast their letters in metal`,
    `The ${people} begin to print, with letters cut in steel and poured in lead`,
    `A workshop of the ${people} sets a page from little metal letters`,
    `The letters of the ${people} are poured into moulds`,
  ],
  [
    ', and every copy of a letter is the same from now on',
    '. It is the end of beautiful handwriting, and the start of misprints',
    '. A book now costs less than a cow, and the cow is worried',
    '. The scribes come to look, and are very quiet on the way home',
    '. Whoever cut them has decided for everybody what a letter looks like',
  ],
];
/** The granary is empty, or there never was one. */
export const breadRunsOut = (town: string, granary: boolean): string[][] => [
  [
    `Bread runs out in ${town}`,
    `The ovens of ${town} go cold`,
    `There is no flour left in ${town}`,
    `In ${town} the bakers close, one street after another`,
    `${town} eats its last bread, and then its seed corn`,
  ],
  granary
    ? [
        '. The granary was already empty',
        '. The granary doors stand open, to show that there is no point in breaking them',
        '. In the granary they are sweeping the floor, and eating what they sweep',
      ]
    : [
        '. There was no granary',
        '. A granary had been spoken of, and too dear',
        '. Nobody had built a place to keep last year’s grain, because last year had been good',
      ],
];
/** People try something against a sickness they do not understand. */
export const theyTry = (people: string, near: string, cure: string, belief: string): string[][] => [
  [
    `The ${people} near ${near} begin ${cure}`,
    `After the last burials the ${people} near ${near} take to ${cure}`,
    `Near ${near} the ${people} are ${cure} now`,
    `Someone among the ${people} near ${near} tries ${cure}, does not die, and has followers by the evening`,
    `The healers of the ${people} near ${near} advise ${cure}`,
  ],
  [
    `, because ${belief}`,
    `. The reason given is that ${belief}`,
    `. Everybody knows that ${belief}`,
    `. It stands to reason, they say: ${belief}`,
    `. Ask why, and you are told that ${belief}, slowly, as if to a child`,
  ],
];
/** A faith takes a plant into its rites. `does` is what the plant does, as in "shows things that are not there". */
export const holyPlant = (faith: string, plant: string, does: string): string[][] => [
  [
    `The priests of ${faith} begin to use ${plant} in the holy rooms`,
    `${faith} takes ${plant} into its rites`,
    `The priests of ${faith} have found out about ${plant}, and call it a gift`,
    `On holy days there is ${plant} on the altars of ${faith}`,
  ],
  [
    `. It ${does}. Nobody else may pick it`,
    `. It ${does}, which is taken as an answer`,
    `. It ${does}. The gardeners had known that for years, and had not thought it holy`,
    `. It ${does}. Attendance goes up`,
  ],
];
/** A people moves to another calendar. */
export const newDates = (people: string, calendar: string, how: string): string[][] => [
  [
    `The ${people} take up ${calendar}, ${how}`,
    `The ${people} go to bed in one year and wake up in another: they now keep ${calendar}, ${how}`,
    `From today the ${people} count their years by ${calendar}, ${how}`,
    `The ${people} give up their own dates and keep ${calendar}, ${how}`,
  ],
  [
    '. Birthdays have to be worked out again',
    '. In the villages two dates are painted on every door',
    '. Debts fall due on a day that nobody can find',
    '. The old go on counting the old way, under their breath',
    '. Tenants ask, politely, what became of the missing days',
    '. The feast days have moved, and the hens have not been told',
  ],
];
/** One people found out the hard way, and changes how it works. `care` is a noun: "a law that ...", "props every two paces". */
export const afterwards = (town: string, people: string, care: string): string[][] => [
  [
    `After what happened in ${town}, the ${people} have ${care}`,
    `The ${people} have learnt something from ${town}. They have ${care}`,
    `Nobody among the ${people} wants another ${town}. They now have ${care}`,
    `${town} is not spoken of much, but the ${people} have ${care}`,
  ],
];
/** The last master of a craft is gone, and somebody starts from nothing. */
export const beginsAgain = (people: string, craft: string, who: string, town: string): string[][] => [
  [
    `Nobody among the ${people} is left to teach ${craft}`,
    `The last of the ${people} who could teach ${craft} is dead`,
    `Among the ${people} ${craft} is something that grandparents used to talk about`,
  ],
  [
    `. ${who} of ${town} begins again, from old things and broken ones`,
    `. ${who} of ${town} takes an old piece apart to see how it was done, and is not sure`,
    `. ${who} of ${town} tries it alone, gets it wrong for some years, and then less wrong`,
    `. ${who} of ${town} has no teacher and a great deal of patience`,
  ],
];
/** A faith dies. */
export const lastPrayer = (faith: string): string[][] => [
  [
    `No one is left to pray in ${faith}`,
    `The last who prayed in ${faith} is buried, with the wrong words, by neighbours who meant well`,
    `Somewhere the last prayer of ${faith} is said, and nobody knows that it was the last`,
    `${faith} has nobody left. The gods of it, if there were any, have the evening off`,
    `The door of the last house of ${faith} is shut, by somebody who only came for the bricks`,
  ],
];
/** Two peoples walk out of a realm together. */
export const foundedTogether = (a: string, b: string, from: string, to: string): string[][] => [
  [
    `The ${a} and the ${b} have different gods for bread and no word in common for tomorrow`,
    `The ${a} and the ${b} have never agreed on anything, except about ${from}`,
    `The ${a} bring the drums and the ${b} bring the ladders`,
    `For years the ${a} and the ${b} have stood in the same queue in front of the same closed window`,
    `The ${a} and the ${b} share a market, a river and a tax collector`,
  ],
  [
    `. They walk out of ${from} together and found ${to}`,
    `. Now they leave ${from}, side by side, and call it ${to}`,
    `. Out of that comes ${to}, and ${from} is smaller by both of them`,
    `. ${to} is theirs from today, and ${from} hears of it by letter, in two languages`,
  ],
];
/** An old realm is back. */
export const isBack = (name: string, from: string): string[][] => [
  [
    `${name} rises again`,
    `The old flag of ${name} comes out from under the floorboards`,
    `Songs kept ${name} alive, and now it has an army`,
    `People take the old coins of ${name} out of the wall`,
    `There is ${name} on the map again`,
  ],
  [
    `. The soldiers of ${from} go home`,
    `. ${from} has less land than it thought`,
    `. Its people throw off ${from}`,
    `. In the capital of ${from} they ask which province that was`,
    `. Those who remember it for themselves are asked to sit in the front row, and there are not many`,
  ],
];
/** A heap has poisoned the ground around it. */
export const heapLeaks = (town: string): string[][] => [
  [
    `Something in the heap outside ${town} has been leaking for years`,
    `The grass on the heap outside ${town} grows beautifully, and in one colour too many`,
    `Dogs will not go near the heap outside ${town} any more`,
    `The brook below the heap of ${town} has begun to foam`,
  ],
  [
    '. The wells near it are shut, and so is the inquiry',
    '. The land around it is spoiled',
    '. Those who put it there had moved away, some of them quite recently',
    '. The fields next to it are sold, at a very good price, to a stranger',
  ],
];
/** A town that marches instead of rioting. `over` is a noun: "the war", "the taxes". */
export const inTheStreets = (town: string, over: string, realm: string): string[][] => [
  [
    `Half of ${town} walks through the streets with signs about ${over}`,
    `In ${town} they sit down on the bridge over ${over}, and will not get up`,
    `The students of ${town} march about ${over}, and their teachers march behind them`,
    `The shops of ${town} stay shut for a day. The notes on the doors are about ${over}`,
    `A song about ${over} is sung in ${town} all night, by more people than know the words`,
  ],
  realm
    ? [
        `. Nobody is hurt, and ${realm} promises to think about it`,
        `. ${realm} sends somebody to listen, who is seen to write things down`,
        `. ${realm} says that it hears them, and shuts the window`,
        '. The police bring tea. It is that sort of town',
        '. By evening everybody has gone home, a little hoarse, and a little less angry',
      ]
    : ['. Nobody is hurt, and nobody answers', '. There is no government to be angry at, which spoils it somewhat'],
];

/** Sailors that the sea puts down somewhere else. `trade` when one of them knows something new. */
export const ashore = (n: number, from: string, host: string, trade: boolean): string[][] => [
  [
    `${n} sailors of the ${from} are washed up among the ${host}`,
    `The sea leaves ${n} sailors of the ${from} on a beach of the ${host}, alive and very surprised`,
    `A mast comes ashore among the ${host} with ${n} of the ${from} holding on to it`,
    `${n} of the ${from} walk out of the surf in the country of the ${host}`,
    `Children of the ${host} find ${n} sleeping strangers on the sand. They are ${from}`,
  ],
  [
    '. They are fed, laughed at and kept',
    '. Nobody understands them, and everybody has them to dinner',
    '. In spring some of them could go home, and do not',
    '. They ask for the way home, and are given soup',
    '. By the second winter they are somebody’s sons in law',
  ],
  trade
    ? [
        '. One of them knows a trade that nobody there had seen',
        '. One of them picks up a tool, shakes his head and makes a better one',
        '. What the oldest of them does with his hands is watched by half the village',
      ]
    : [''],
];
/** The ground moves under a town. */
export const quakes = (at: string): string[][] => [
  [
    `The earth shakes ${at} to the ground`,
    `The dogs of ${at} leave in the evening. In the night the ground follows them`,
    `For as long as it takes to say a prayer the ground at ${at} is water`,
    `The bells of ${at} ring by themselves, once, and come down with their towers`,
    `A crack runs through ${at} from one end to the other, and the houses lean in to look`,
    `Near ${at} a hill sits down`,
  ],
  ['', '', '. People sleep in the fields until winter', '. The walls that are left are propped up with the doors of the others', '. The old houses of wood are still standing, and their owners are very polite about it'],
];
/** Two faiths that shared their holy places for too long to be two. */
export const joined = (a: string, b: string, x: string): string[][] => [
  [
    `Shrines shared by ${a} and ${b} give rise to a joined faith, ${x}`,
    `Where ${a} and ${b} have used the same roof for long enough, the children pray to both at once. It gets a name, ${x}`,
    `Between ${a} and ${b} there is a country where nobody could say which of the two they hold. Now they can: ${x}`,
    `A priest of ${a} and a priest of ${b} quarrel over one altar and find that they agree. Both are thrown out, and begin ${x}`,
      `For years people have gone to ${a} in the morning and to ${b} in the evening, to be on the safe side. The safe side has a name now: ${x}`,
      `${x} takes the feasts of ${a} and the songs of ${b}. The fasts of both are found to be a misunderstanding`,
      `A child asks why ${a} and ${b} say the same thing in different hats. It takes the grown ups eleven years to answer, and the answer is ${x}`,
      `The holy books of ${a} and ${b} are bound together by a thrifty binder. Those who read it from end to end call themselves ${x}`,
  ],
];
/** A kind of magic that nobody can do any more. `by` is the faith that saw to it, if one did. */
export const artLost = (art: string, at: string, by: string): string[][] => [
  [
    `The last person who could do ${art} dies near ${at}`,
    `Near ${at} they bury the last one who knew ${art}`,
    `${art} ends near ${at}, in an ordinary bed`,
    `An old woman near ${at} was the last who could do ${art}, and had told nobody that she was`,
  ],
  by
    ? [`. ${by} had seen to it that there were no pupils`, `. ${by} sends somebody to the funeral, to be sure`, `. Anybody who might have learned it had heard what ${by} thinks of that`]
    : [
        '. There is a book about it, but the book leaves something out',
        '. The pupils had all found something that pays',
        '. For a year people try to do it from memory, and one of them loses a thumb',
        '. Nobody notices until somebody needs it',
      ],
];

/** Forts along a border become one wall. */
export const walled = (p: string, from: string, to: string, years: number): string[][] => [
  from === to
    ? [
        `${p} joins its forts near ${from} into one long wall`,
        `Around ${from} one can now walk from fort to fort without touching the ground. ${p} calls it the wall`,
        `${p} closes the last gap between its forts near ${from}`,
      ]
    : [
        `${p} joins its forts from ${from} to ${to} into one long wall`,
        `One wall runs from ${from} to ${to} now, and ${p} is on the inside of it`,
        `${p} closes the last gap in the wall between ${from} and ${to}`,
        `A soldier of ${p} walks from ${from} to ${to} on top of a wall, to show that it can be done`,
      ],
  [
    `. It took ${years} years, and most of the stone was carried by people who had no opinion about the border`,
    `. Those who laid the first stones ${years} years ago are not there to see it`,
    `. ${years} years of stone. The goats need a day to find a way round, and tell nobody`,
    `. It has cost ${years} years and has eleven gates, and the smugglers have keys for four`,
  ],
];
/** The people take a realm over. `n` is how many crowns next door are worried by it. */
export const risen = (old: string, now: string, n: number): string[][] => [
  [
    `Revolution in ${old}. It is now ${now}`,
    `The crowd before the palace of ${old} does not go home, and in the morning there is no palace to speak of. It is ${now} now`,
    `The guards of ${old} are ordered to fire, and look at each other. By evening it is ${now}`,
    `In ${old} the bread runs out on the same day as the patience. ${now} is read out from a balcony`,
    `${old} is over. The new stamps say ${now}, and are still wet`,
  ],
  n > 1
    ? [
        `. ${n} neighbouring crowns sleep badly`,
        `. ${n} neighbouring courts have their guards sworn in again, with a rise`,
        `. In ${n} countries next door the news is forbidden, and known by lunch`,
        `. The rulers of ${n} neighbouring realms suddenly take an interest in the price of bread`,
      ]
    : [''],
];
