// How the rise of something worshipped is told, in parts for `woven`.
/** Something worshipped gets a building. */
export const shrine = (what: string, at: string): string[][] => [
  [
    `${what} has a shrine near ${at}`,
    `Near ${at} they put a roof over the place where people talk to ${what}`,
    `Somebody near ${at} lays one stone for ${what}, and by autumn there are walls`,
    `The path to ${what} near ${at} is wide enough for a cart now, and there is a door at the end of it`,
    `${what} gets a house near ${at}, larger than those of the people who built it`,
  ],
  [
    ', and someone whose whole work is to sweep it',
    '. Candles are sold outside',
    '. It has a bowl for coins, and the bowl has a guard',
    '. Taking the shoes off was somebody’s idea, and now it is a rule',
    '. There is a quarrel about who keeps the key',
    '. The first person to ask what it is all for is shown out politely',
  ],
];
/** One step below a god. */
export const nearlyGod = (what: string, at: string): string[][] => [
  [
    `Sick people are carried to ${what} near ${at}, and some walk home`,
    `They come to ${what} near ${at} from three valleys away, and go home quieter`,
    `Judges near ${at} make witnesses swear by ${what}, and it works`,
    `A child born near ${at} is named after ${what}, and then every second one is`,
    `Nobody near ${at} begins anything without asking ${what} first`,
  ],
  [
    '. It is not a god. It is not far from one either',
    '. Priests of older gods come to look, and do not like what they see',
    '. If it is not listening, it is good at pretending',
    '. A few more of these, and heaven will need another chair',
  ],
];
/** A god makes somewhere for its dead to go. */
export const placeForDead = (god: string, faith: string): string[][] => [
  [
    `${god} makes a place for the dead of ${faith}`,
    `The dead of ${faith} have somewhere to go from now on. ${god} made it`,
    `${god} clears a corner of the sky for those who died with ${faith}`,
    `Until now the dead of ${faith} went nowhere in particular. ${god} opens a door for them`,
    `${god} counts the dead of ${faith} and begins to build`,
  ],
  [
    '. The first ones to arrive are asked to excuse the state it is in',
    '. It is larger than needed, which worries people',
    '. The rules are on the gate, and they are the ones they had at home',
    '. Dreams about it are very alike, down to the furniture',
    '. The living ask what it looks like, and are told to be patient',
  ],
];
