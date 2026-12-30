// Where the dead go. Every faith says something about it. Where its god is real and has answered, the place is there, and
// looks the way that god and its people would make it. Where nobody ever answered, the dead find an open door and nothing
// behind it, and most of them stay near home. Each land is put together from the tables below.
import { authority, type AuthKey } from '../divine/authority';
import { hash } from '../rng';
import type { Religion, World } from '../types';

export interface Land {
  rel: number;
  /** The god that made it, or 0 where it is only believed in. */ by: number;
  y: number;
  /** Thousands who are there. */ souls: number;
  /** What it looks like, who gets the good end, what the bad end is, and who keeps the door: places in the tables. */
  look: [number, number, number, number];
  /** The year it came apart, once it has. */ fell?: number;
}
/** By what the god is a god of. The last list serves anybody. */
const PLACES: Partial<Record<AuthKey, string[]>> = {
  sea: [
    'a coast with the tide always out, where everything ever lost at sea is lying in rows',
    'a ship with one more deck than anybody has counted',
  ],
  river: [
    'a ferry landing on the far bank, with the fires lit',
    'a river that runs uphill, so that one can sit down and be carried to where one was happy',
  ],
  mountain: [
    'a hut above the clouds with a very long table',
    'the inside of a mountain, lit by those who remember being warm',
  ],
  fire: [
    'a hearth as large as a town, with a place round it for everybody who was ever cold',
    'a forge where people are made again, slowly, and complain about the shape',
  ],
  forest: [
    'a wood in which every tree is somebody, and birds are messages',
    'an orchard that is always one week before harvest',
  ],
  frost: ['a white plain where nobody is tired', 'a sleep under snow, with the promise of being called'],
  sand: ['a well with a rope that reaches', 'a tent whose fourth wall is the stars'],
  sky: [
    'a stair with a landing for every good deed, and a view',
    'a wide place where people are light enough to be moved by a kind word',
  ],
  sun: ['a long afternoon', 'a south wall with a bench along it'],
  night: [
    'a street at night where every window is lit and every door is known',
    'a dark room in which nobody is afraid',
  ],
  harvest: ['a field that has been brought in, and the evening after it', 'a kitchen'],
  war: [
    'a camp where the wounded get up in the evening and eat with whoever did it',
    'a hall with too many swords on the wall and not one that is sharp',
  ],
  law: ['an office with a fair queue', 'a town in which every lock has been taken off'],
  love: [
    'a house where whoever one waited for comes in and hangs up a coat',
    'a dance at which nobody stands by the wall',
  ],
  death: [
    'a door, a porter, and behind it the same street, but quieter',
    'a great many small rooms, each with a chair and the right book',
  ],
  memory: [
    'a day one has had already, chosen by somebody who was there',
    'a library in which each reads the others',
  ],
  dream: [
    'a dream that stops when somebody asks whether it is one',
    'the place one always dreams of, with the missing room found',
  ],
  void: ['something with no walls, that listens', 'a corridor'],
  hoard: [
    'a counting house where each is paid what was owed',
    'a treasury one may walk through, and not touch',
  ],
  moon: [
    'a shore at low tide, lit well enough to read by',
    'the other side of the moon, which turns out to be furnished',
  ],
  wind: [
    'a high road with the wind always behind one',
    'a kite, and somebody who will not let go of the string',
  ],
  hearth: [
    'a kitchen with too many cooks, all of them related',
    'a chair by the fire that nobody has sat in since',
  ],
  swarm: [
    'a city with six sides to every room, and work, and nobody alone',
    'a summer meadow, very loud, seen from very near the ground',
  ],
  luck: ['a table where the losing stops', 'a road with a fork in it, and both ways are right'],
};
const ANY = [
  'a town much like the one they left, with better weather',
  'a meadow, and somebody calling from the house',
  'a waiting room with good chairs',
];
interface Judge {
  /** Who gets the good end of it. */ good: string;
  pull: (r: Religion) => number;
}
const JUDGES: Judge[] = [
  { good: 'those who died with a weapon in the hand', pull: r => 1.4 * r.milit },
  { good: 'those who kept every feast and every fast', pull: r => 1.1 * r.hier },
  { good: 'those who fed somebody they did not like', pull: r => 1.2 * r.toler },
  { good: 'those who believed, whatever else they did', pull: r => 1.2 * r.zeal },
  { good: 'those whose names are still said aloud at home', pull: r => (r.folk ? 1.3 : 0.4) },
  { good: 'those who left things in better order than they found them', pull: () => 0.6 },
  { good: 'those who paid for the lamp oil', pull: r => 0.5 * r.hier + 0.3 * (1 - r.zeal) },
  { good: 'everybody, after a talk', pull: r => 0.9 * r.toler * (1 - r.zeal) },
];
const ENDS = [
  'the others hold the door for them, for ever',
  'the others must listen to everything that was said about them after they left the room',
  'the others carry water in a cup with a hole, and are told that it is nearly full',
  'the others wait outside in the wind, which knows what they did',
  'the others are given exactly what they wanted, every day',
  'the others are sent back to look, and cannot touch anything',
  'the others go on arguing, in a room made for it',
  'the others are forgotten first, which is worse than it sounds',
  'the others work in the kitchen until they are thanked by somebody they wronged',
];
const DOORS = [
  'a dog that likes everybody and lets in half',
  'a woman with a list and no pen',
  'the first one who ever died, who would like to be relieved',
  'a child who asks one question',
  'a pair of scales, and a clerk who apologises for them',
  'nobody. People turn round by themselves',
  'their own grandmother',
  'a gate that opens inwards for those who do not push',
];
const best = <T>(a: T[], f: (x: T, i: number) => number) =>
  a.reduce((b, x, i) => (f(x, i) > f(a[b], b) ? i : b), 0);
export function design(w: World, r: Religion, by: number): Land {
  const h = (k: number) => hash(w.cfg.seed ^ 0x50f1, r.id * 7 + by, k);
  const own = best(JUDGES, (j, i) => j.pull(r) + (h(i + 20) % 100) / 170);
  return {
    rel: r.id,
    by,
    y: w.year,
    souls: 0,
    look: [h(1) % 97, own, h(2) % ENDS.length, h(3) % DOORS.length],
  };
}
/** What it is like there, in words. */
export function lookOf(w: World, l: Land): string[] {
  const g = l.by ? w.pan?.gods[l.by - 1] : null;
  const k = g?.auth?.[0]?.k;
  const places = [...((k && PLACES[k]) || ANY)];
  const place = places[l.look[0] % places.length];
  return [
    `It is ${place}`,
    `The good end of it is for ${JUDGES[l.look[1]].good}, and ${ENDS[l.look[2]]}`,
    `At the door is ${DOORS[l.look[3]]}`,
    ...(k ? [`${g!.name} made it, being a god of ${authority(k).name}`] : []),
  ];
}
