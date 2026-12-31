// What is said about rivers, bridges and canals. Each line is said only where it is true.
import { fresh, woven } from '../core';
import { inYears } from '../words/time';
import type { World } from '../types';
import { bridgeKind } from './bridge-kinds';
import type { Bridge } from './bridges';

const nameOf = (b: Bridge) => bridgeKind(b.kind).name.toLowerCase();
export const an = (s: string) => (/^[aeiou]/.test(s) ? `an ${s}` : `a ${s}`);
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A town that is a realm of its own does not build near itself. */
const plain = (s: string) => s.replace(/^the /, '').replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const place = (at: string, who: string | null) => (who && plain(who) === plain(at) ? 'its own walls' : at);

/** `payer` is the realm, or null when the people of the place built it. `old` is what was there before. */
export function bridgeBuilt(
  w: World,
  near: string,
  payer: string | null,
  b: Bridge,
  old: Bridge | undefined,
): string {
  const what = nameOf(b);
  const at = place(near, payer);
  const last = old?.past[old.past.length - 1];
  const again = old?.fell && last && last[0] === b.kind;
  const tail = old?.fell
    ? [
        `. The one before it stood for ${inYears(Math.max(1, last![2] - last![1]))}`,
        `. The last one fell ${inYears(w.year - old.fell)} ago`,
        old.how === 'flood'
          ? '. It is a hand higher than the one that the river took'
          : '. The feet of the last one are still in the water',
      ]
    : old
      ? [
          `. The ${bridgeKind(old.past[old.past.length - 1]![0]).name.toLowerCase()} beside it is taken down`,
          '. The old one is sold, plank by plank',
        ]
      : [
          '. The ferryman is asked to the opening and does not come',
          '. Until now people went by boat, or waited for a dry month',
          '. The first to cross is a goat',
          '. Two villages find out that they are cousins',
          '. Old people walk over it and back, only to have done it',
          '. The price of eggs is the same on both sides from now on',
          '. Some still take the ferry, out of loyalty',
          '',
        ];
  const head = payer
    ? [
        `${payer} builds ${an(what)} near ${at}`,
        `${upper(an(what))} goes up over the river near ${at}, and ${payer} pays`,
        `Near ${at} the river has ${again ? 'a bridge again' : an(what)}, paid for by ${payer}`,
      ]
    : [
        `The people near ${at} put ${an(what)} over the river`,
        `There is ${an(what)} near ${at} now. Nobody asked for leave`,
        `${upper(an(what))} is finished near ${at}, by those who were tired of getting wet`,
      ];
  return woven(w, head, tail);
}
export const bridgeTaken = (w: World, at: string, b: Bridge) =>
  woven(
    w,
    [
      `The river near ${at} takes the ${nameOf(b)}`,
      `High water carries off the ${nameOf(b)} near ${at}`,
      `The ${nameOf(b)} near ${at} stands until noon, with the whole river leaning on it, and then it does not`,
      `Trees come down with the flood near ${at} and pile up against the ${nameOf(b)}, and it goes`,
    ],
    [
      `. It had stood for ${inYears(Math.max(1, w.year - b.y))}`,
      '. There is a crowd on both banks, and nobody on either can get home',
      '. The ferryman gets his boat out before the rain stops',
      '. Parts of it are found on the coast, or somebody says so',
    ],
  );
export const bridgeBroken = (w: World, at: string, b: Bridge) =>
  woven(
    w,
    [
      `The ${nameOf(b)} near ${at} is broken in the fighting`,
      `Soldiers bring down the ${nameOf(b)} near ${at} behind them`,
      `Whoever was losing near ${at} took the ${nameOf(b)} with them`,
    ],
    [
      '. Some of their own were still on it',
      '. It stops the enemy for a day and the market for years',
      `. It was ${inYears(Math.max(1, w.year - b.y))} old`,
      '',
    ],
  );
export const bridgeAged = (w: World, at: string, b: Bridge) =>
  woven(
    w,
    [
      `The ${nameOf(b)} near ${at} falls into the river on a quiet day`,
      `One morning the middle of the ${nameOf(b)} near ${at} is gone`,
      `Nobody has mended the ${nameOf(b)} near ${at} for a long time, and now nobody needs to`,
    ],
    [
      `. It was ${inYears(Math.max(1, w.year - b.y))} old`,
      '. Two letters about it are found in a drawer',
      '. The last cart over it had been a heavy one',
      '',
    ],
  );
export const bridgeDry = (w: World, at: string, b: Bridge) =>
  fresh(w, [
    `The ${nameOf(b)} near ${at} stands over dry sand. The river has gone, and people walk under it, to have done so`,
    `Near ${at} there is ${an(nameOf(b))} and no river. Goats sleep in its shade`,
  ]);
export const bedRaised = (w: World, at: string) =>
  fresh(w, [
    `The banks of the river near ${at} have been raised so often that the water runs higher than the roofs. Boats go by above the washing`,
    `Near ${at} one climbs up to the river now. Every flood has left its mud in the bed, and every year the banks were made a little higher`,
    `Whoever digs a well near ${at} is told not to dig toward the river. It lies above the fields, and everybody knows what holds it there`,
  ]);
export const dugOut = (w: World, p: string, ruler: string, at: string) =>
  woven(
    w,
    [
      `${ruler} of ${p} has the river near ${at} dug out`,
      `${p} sends thousands with baskets to the river near ${at}, and they carry its bed away`,
      `The mud of a century is taken out of the river near ${at}, by order of ${ruler} of ${p}`,
    ],
    [
      '. It is the dullest thing that anybody has done for that valley, and the best',
      '. No song is made about it',
      '. The fields beside it get the mud, and are glad of it',
      '. It should hold for some time',
    ],
  );
/** `long`: provinces of the old bed that are dry. `dry` and `wet` are the largest towns that lost and got the river. */
export function courseChanged(
  w: World,
  at: string,
  long: number,
  dry: string | undefined,
  wet: string | undefined,
): string {
  const head = [
    `The river breaks out near ${at} and does not go back`,
    `Near ${at} the river finds a lower way, and takes it`,
    `When the water falls near ${at}, the river is somewhere else`,
  ];
  const old = [
    ...(long > 2 ? [`. ${long} days of its old bed lie dry`] : ['. Its old bed is a line of ponds']),
    ...(dry
      ? [`. ${dry} wakes up without a river`, `. The boats of ${dry} lie on sand`]
      : ['. The fish are eaten within a week']),
  ];
  const tail = wet
    ? [`. ${wet} has one, which it had not asked for`, `. It runs past ${wet} now`]
    : [
        '. Two villages go to court about who owns the old bed',
        '. The maps are wrong, and stay so for years',
        '',
      ];
  return woven(w, head, old, tail);
}
export function canalDug(
  w: World,
  p: string,
  ruler: string,
  near: string,
  a: string,
  b: string,
  far: number,
  ships: boolean,
): string {
  const at = place(near, p);
  const head = ships
    ? [
        `${p} cuts through the land near ${at}, and ships no longer go round it`,
        `Near ${at} two seas meet in a ditch that ${p} has dug`,
      ]
    : [
        `${p} digs a canal near ${at}, from water to water`,
        `${ruler} of ${p} has a canal dug near ${at}`,
        `Near ${at} the carts are sold. ${p} has dug a canal`,
      ];
  return woven(w, head, [
    `. Boats can go from ${a} toward ${b} without being unloaded there`,
    far > 2
      ? `. It is ${far} days long, and more people have dug it than live in most towns`
      : '. It is short, and nobody can think why it was not done before',
    '. Those who dug it get a day off and a stone with somebody else’s name on it',
    '. The carters of the place hold a meeting about it, too late',
    '. The price of grain falls at one end of it and rises at the other',
  ]);
}
export const canalLost = (w: World, at: string, years: number) =>
  fresh(w, [
    `The canal near ${at} is full of reeds. Boats used it for a part of its ${years} years, and then no more`,
    `Children walk across the canal near ${at} and do not know that it is one`,
    `The canal near ${at} is given up. Herons take it over`,
  ]);
export const newPort = (w: World, town: string, mouth: boolean) =>
  woven(
    w,
    mouth
      ? [
          `${town} lies where the river meets the sea, and now everything stops there to be weighed`,
          `River boats and sea ships both end at ${town}, and neither can go on as the other`,
        ]
      : [
          `At ${town} loads are taken off the boats and put on carts, and the town takes a little of each`,
          `The boats go no further than ${town}. Everything else about the town follows from that`,
        ],
    [
      '. There are more inns than temples, and a smell',
      '. The porters have a guild',
      '. The harbour master is richer than the mayor',
      '. Every language is spoken there, loudly',
    ],
  );
