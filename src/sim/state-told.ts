// What states do so often that one line would be read a hundred times: rise, make peace, change rulers, change faith.
// Each function returns parts for `woven`. A part may use only what it is given, because everything told has to be true.
type Parts = string[][];

/** Where a town stands and how its people live, as far as a founding needs to know. */
export interface Seat {
  river: boolean;
  coast: boolean;
  dry: boolean;
  high: boolean;
  /** They follow herds. */ herds: boolean;
}
/** A state is founded. `realm`, `town` and `who` are ready to be read, `kin` is the people. */
export function founded(realm: string, town: string, who: string, kin: string, seat: Seat): Parts {
  const why = [
    '. It begins as a quarrel about who decides',
    '. The first law is about whose turn it is',
    '. There are more guards than walls, for now',
    '. Not everybody was asked',
  ];
  if (seat.river) why.push('. Whoever holds the ford holds the rest', '. The river needs somebody to say who digs');
  if (seat.coast) why.push('. The boats pay first', '. The beach is measured, and then taxed');
  if (seat.dry) why.push('. The well has a guard, and the guard has a chief', '. Whoever counts the water counts everybody');
  if (seat.high) why.push('. It is easier to defend than to feed', '. There is one road up, and a man on it');
  if (seat.herds) why.push('. Its borders are wherever the herds are', '. The throne is packed up twice a year');
  return [
    [
      `${realm} is founded at ${town} by ${who}`,
      `${who} rules ${town} and calls it ${realm}`,
      `The elders of the ${kin} at ${town} stop meeting, and ${who} decides instead. It is ${realm} now`,
      `${who} takes a share of every harvest around ${town}, and in return there is ${realm}`,
      `Round ${town} the ${kin} have one chief and one name: ${who}, and ${realm}`,
      `${who} sits down on a high chair in ${town}, and there is ${realm}`,
      `The villages round ${town} swear to ${who}. Together they are ${realm}`,
    ],
    why,
  ];
}
/** A war ends and land changes hands. `took` is "14 provinces", "one province" or "tribute". */
export const wonPeace = (war: string, winner: string, loser: string, took: string, years: number): Parts => [
  [
    `${war} ends. ${winner} takes ${took} from ${loser}`,
    `${loser} asks for terms, and ${war} ends. ${winner} takes ${took}`,
    `After ${years < 2 ? 'one summer' : `${years} years`} ${war} is over. ${loser} gives ${winner} ${took}`,
    `Peace is signed on a drum. ${loser} gives ${winner} ${took}, and ${war} is over`,
    `${winner} wins ${war}, and ${took} from ${loser}`,
    `${war} is settled in a tent. It costs ${loser} ${took}, which ${winner} will be keeping`,
  ],
  took === 'tribute'
    ? ['', '. It is paid every spring, with a face', '. The first cart is weighed twice', '. No border moves']
    : [
        '',
        '',
        '. The maps are drawn again, and the taxes sooner',
        '. The people there learn a new anthem',
        '. The border stones are moved at night, to spare feelings',
        '. The new governor asks where everything is',
      ],
];
/** A war ends where it began. */
export const drawnPeace = (war: string, a: string, b: string, years: number): Parts => {
  const long = years < 2 ? 'a year' : `${years} years`;
  return [
    [
      `${war} ends with nothing gained after ${long}`,
      `After ${long} of ${war} the border is where it was`,
      `${a} and ${b} are too tired for ${war}, and stop`,
      `${war} ends in a draw after ${long}. Both sides hold a parade`,
      `${war} is called off after ${long}. ${a} and ${b} keep what they had`,
    ],
    ['', '', '. The widows are not asked to the feast', '. Both of them say that they won', '. The reason for it is not mentioned'],
  ];
};
/** A ruler who lost a war loses the throne too. */
export const toppled = (old: string, realm: string, next: string, title: string): Parts => [
  [
    `Defeated, ${old} of ${realm} is dragged from the palace`,
    `${realm} has lost a war and blames ${old}, who leaves by the kitchen door`,
    `The guards of ${realm} open the gate themselves, and ${old} is no longer in charge`,
    `A lost war costs ${old} the throne of ${realm}`,
    `${old} comes home to ${realm} beaten, and finds the locks changed`,
  ],
  [`. ${next} is made ${title}`, `. ${next} is ${title} by evening`, `. They crown ${next} ${title}, quickly`],
];
/** A ruler takes up the faith that most of the people already have. */
export const converted = (who: string, realm: string, faith: string): Parts => [
  [
    `${who} of ${realm} embraces ${faith}`,
    `${who} of ${realm} is seen at prayer with everybody else, and it is ${faith}`,
    `${who} makes ${faith} the faith of the court of ${realm}`,
    `The court of ${realm} finds out what its cooks have believed for years: ${who} turns to ${faith}`,
    `${who} kneels in front of the whole of ${realm} and gets up a follower of ${faith}`,
  ],
  [
    '',
    '. Most of the people were there already',
    '. The nobles discover that they had always felt that way',
    '. The old court priest keeps the house, not the job',
    '. It is good for the soul and for the taxes',
  ],
];
/** What is known about a ruler on the day of the funeral. */
export interface Life {
  years: number;
  won: number;
  lost: number;
  /** Provinces on the first day and on the last. */ from: number;
  to: number;
}
/** A ruler with a byname dies. */
export function buried(who: string, realm: string, how: string, life: Life): Parts {
  const after = [''];
  const { years, won, lost, from, to } = life;
  if (years > 30) after.push(`. Hardly anybody remembers another ruler`, `. ${years} years are a long time to sit`);
  if (years < 6) after.push('. The coins with that face are still new', '. The crown had just been made to fit');
  if (won > 2 && won > lost) after.push(`. ${won} wars won, and none of them helps now`);
  if (lost > 1 && lost >= won) after.push(`. The ${lost} lost wars are not in the speech`);
  if (to > from * 1.5) after.push(`. The realm is larger than it was, and so is the grave`);
  if (to < from * 0.7) after.push('. There is less to inherit than there was');
  return [
    [
      `${who}, ruler of ${realm}, is dead (${how})`,
      `${realm} buries ${who} (${how})`,
      `The bells of ${realm} ring for ${who} (${how})`,
      `${who} is dead (${how}), and ${realm} wears black`,
      `After ${years < 2 ? 'one year' : `${years} years`} on the throne of ${realm}, ${who} is dead (${how})`,
    ],
    after,
  ];
}
/** A house has run out, and somebody else sits down. */
export const newHouse = (old: string, house: string, who: string, realm: string): Parts => [
  [
    `The ${house} ends with ${old}`,
    `${old} was the last of the ${house}`,
    `No child, no cousin, no one: the ${house} is finished`,
    `The ${house} runs out of heirs with ${old}`,
    `They look through the papers of ${old} for an heir, and then through those of the whole ${house}`,
    `${old} is buried, and the ${house} with ${old}`,
  ],
  [
    `. ${who} seizes ${realm}`,
    `. ${who} was nearest to the throne of ${realm}, and sat down`,
    `. ${who} takes ${realm} before the funeral is over`,
    `. ${realm} passes to ${who}, who had the guards`,
    `. ${who} offers to look after ${realm}, and is not asked for how long`,
    `. The council of ${realm} argues for nine days and picks ${who}, to be able to go home`,
    `. In the morning ${who} is wearing the crown of ${realm}, and it fits well enough`,
  ],
];
/** One people has become two. `old` and `now` are the names of the peoples. */
export const drifted = (town: string, old: string, now: string): Parts => [
  [
    `The speech of ${town} has drifted a long way from that of the other ${old}`,
    `Traders from ${town} need an interpreter to talk to other ${old}`,
    `For a long time nobody has come to ${town} from the rest of the ${old}`,
    `In ${town} children no longer understand the old songs of the ${old}`,
    `A letter from other ${old} is read aloud in ${town}, and people laugh in the wrong places`,
    `Around ${town} the word for bread is not what other ${old} say`,
    `Visitors from the other ${old} find the manners of ${town} strange, and the food stranger`,
  ],
  [
    `. They are ${now} now`,
    `. They call themselves ${now}`,
    `. Somebody uses the name ${now}, and nobody corrects it`,
    `. When asked who they are, they say ${now}`,
    `. The neighbours call them ${now}, and it stays`,
  ],
];
