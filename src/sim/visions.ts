// Knowledge that is shown and not taught. A god lets somebody see a thing happen: black dust that burns all at once, a lid
// that rattles on a pot. What comes of it is their own work. If they know enough, somebody clever makes the thing it leads
// to. If not, they make of it what people like them make of things, and the picture stays with them until it is of use.
import { C, V, ev, fresh, learn } from './core';
import { clamp } from './dmath';
import { nearCity } from './land';
import { person } from './nobles';
import { chance } from './rng';
import { TECHS, TK, canLearn } from './tech';
import type { World } from './types';

export interface Hint {
  /** What the player picks. */ name: string;
  /** What is seen, as a thing that happens. */ sees: string;
  /** The crafts it points at, the simplest first. */ leads: string[];
  /** What a clever person does with it. */ does: string;
}
export const HINTS: Hint[] = [
  {
    name: 'A seed that falls and comes back',
    sees: 'grain spilled beside the hut, and grain growing there a year later',
    leads: ['farming', 'irrigation', 'rotation'],
    does: 'spills some on purpose',
  },
  {
    name: 'Clay left by the fire',
    sees: 'mud from the riverbank that went hard in the embers',
    leads: ['pottery', 'masonry'],
    does: 'puts more of it into a bigger fire',
  },
  {
    name: 'A green stone that weeps',
    sees: 'a green stone in the hearth, with something bright running out of it',
    leads: ['bronze', 'iron', 'steel'],
    does: 'builds a hotter hearth to see what else will run',
  },
  {
    name: 'A log that rolls',
    sees: 'a boulder riding downhill on a log',
    leads: ['wheel', 'roads'],
    does: 'cuts the log into slices',
  },
  {
    name: 'Marks that stay',
    sees: 'the tracks of a bird in wet clay, dry now and as clear as speech',
    leads: ['writing', 'printing'],
    does: 'makes marks of the same kind for sheep, and then for names',
  },
  {
    name: 'Leaning into the wind',
    sees: 'a leaf on a pond that travels against the ripples',
    leads: ['sailing', 'triremes', 'ocean'],
    does: 'cuts a sail to the shape of the leaf',
  },
  {
    name: 'A stone that always looks north',
    sees: 'a splinter of black rock on a thread, which turns back however it is pushed',
    leads: ['compass', 'ocean'],
    does: 'puts the splinter in a box and takes it to sea',
  },
  {
    name: 'Black dust that burns',
    sees: 'charcoal, yellow earth and the white crust of a stable wall, and a flash that takes the eyebrows',
    leads: ['gunpowder', 'rifles'],
    does: 'puts the dust in a bronze bell, a stone on top of it, and stands well back',
  },
  {
    name: 'A lid that rattles',
    sees: 'a pot on the fire that lifts its own lid',
    leads: ['steam', 'railways'],
    does: 'makes a heavier lid, and fastens a pump to it',
  },
  {
    name: 'Two of a thing, dropped',
    sees: 'a heavy stone and a light one that reach the ground together, against everything the teachers say',
    leads: ['philosophy', 'math', 'science'],
    does: 'drops things for a year and writes all of it down',
  },
  {
    name: 'Small beasts in a drop',
    sees: 'a drop of pond water as large as a room, and what lives in it',
    leads: ['medicine', 'genes'],
    does: 'washes both hands, and then makes everyone else do it',
  },
  {
    name: 'A frog that jumps after death',
    sees: 'the leg of a dead frog that kicks when two metals touch it',
    leads: ['telegraph', 'electric', 'radio'],
    does: 'throws away the frog and keeps the metals',
  },
  {
    name: 'A hawk that does not flap',
    sees: 'a hawk standing still on the wind, and the shape of its wing',
    leads: ['flight', 'orbit'],
    does: 'builds the wing, and tries it from a low roof',
  },
  {
    name: 'A stone that is warm for no reason',
    sees: 'a yellow stone that fogs a plate through its wrapping',
    leads: ['atom', 'fusion'],
    does: 'puts a great many such stones next to each other, slowly',
  },
  {
    name: 'A loom that remembers',
    sees: 'a loom that weaves a rose because of the holes in a card',
    leads: ['computers', 'minds'],
    does: 'asks what else could be woven out of holes',
  },
  {
    name: 'The ground hums',
    sees: 'a bowl of water that shivers where no wind is',
    leads: ['sight', 'charms', 'wards', 'golem', 'gates'],
    does: 'follows the humming to where it is loudest, and stays there',
  },
];
const VISION = {
  /** Chance a year that somebody with the knowledge and the wits makes the thing. */ makes: 0.16,
  /** Years after which they stop trying, and do something else with it. */ tries: 45,
  /** Chance a year that an old picture is understood, once it can be. */ later: 0.05,
  keeps: 600,
};
export interface Vision {
  y: number;
  c: number;
  h: number;
  cul: number;
  who: string;
  /** The year they made something else of it, because they could not do better. */ odd?: number;
  /** What came of it in the end. */ done?: number;
}
/** What this place could make of a hint today: a craft it is ready for. -1 when nothing, -2 when it knows them all. */
export function ready(w: World, c: number, h: Hint): number {
  let open = -2;
  for (const key of h.leads) {
    const t = TK[key];
    if (t === undefined || TECHS[t].off) continue;
    const has = t < 32 ? (w.k0[c] >>> t) & 1 : (w.k1[c] >>> (t - 32)) & 1;
    if (has) continue;
    if (canLearn(w.k0[c], w.k1[c], t)) return t;
    open = -1;
  }
  return open;
}
/** Lets somebody near a place see something. Says why not, when it would be no use. */
export function reveal(w: World, c: number, k: number, say: (t: string) => void): string {
  const h = HINTS[k % HINTS.length];
  if (ready(w, c, h) === -2) {
    return 'They know everything that this could teach them. Show them something else.';
  }
  const cul = w.cul[c];
  const p = person(w, cul, 19);
  (w.visions ??= []).push({ y: w.year, c, h: k % HINTS.length, cul, who: p.name });
  say(
    fresh(w, [
      `${p.name}, who is nobody in particular, sees something near ${nearCity(w, c)}: ${h.sees}. Nobody else was looking`,
      `Near ${nearCity(w, c)} a ${p.fem ? 'girl' : 'boy'} called ${p.name} is shown ${h.sees}. ${p.name} tells everyone, and is sent back to work`,
    ]),
  );
  return '';
}
/** What people make of a thing they do not understand yet, by what kind of people they are. */
const ODD: [
  trait: number,
  says: (who: string, what: string) => string,
  gives: (w: World, c: number) => void,
][] = [
  [
    0,
    (o, s) => `The soldiers find out about ${o}, who saw ${s}. They use it to frighten recruits`,
    (w, c) => (w.asab[c] = clamp(w.asab[c] + 0.08)),
  ],
  [
    1,
    (o, s) =>
      `${o} saw ${s}, and the priests have built a small roof over the spot. Asking how it works is discouraged`,
    (w, c) => (w.unrest[c] *= 0.7),
  ],
  [
    2,
    (o, s) =>
      `${o} saw ${s}, and shows it for money at every fair within a week’s walk. It is the best trick anybody has seen`,
    (w, c) => (w.traffic[c] = Math.min(6, w.traffic[c] + 0.5)),
  ],
  [
    3,
    (o, s) =>
      `${o} reports to the officials that there was ${s}. It is written down, given a number and put on a shelf`,
    () => {},
  ],
  [
    4,
    (o, s) =>
      `${o} saw ${s}, and has made a toy that does the same. Children love it, and nobody over ten sees the point`,
    (w, c) => (w.dev[c] = clamp(w.dev[c] + 0.05)),
  ],
  [
    5,
    (o, s) =>
      `Sailors carry the story of ${o} from port to port. By the third port there was ${s}, and also a mermaid`,
    () => {},
  ],
];
function makeOdd(w: World, v: Vision, h: Hint) {
  const tr = w.cultures[v.cul].tr;
  const [, says, gives] = ODD.reduce((a, x) => (tr[x[0]] > tr[a[0]] ? x : a));
  v.odd = w.year;
  gives(w, v.c);
  ev(w, 'culture', 1, says(v.who, h.sees), v.c);
}
function make(w: World, v: Vision, h: Hint, t: number) {
  const q = TECHS[t];
  const late = !!v.odd;
  v.done = w.year;
  learn(w, v.c, t);
  for (let d = 0; d < 8; d++) {
    const j = w.m.nb[v.c * 8 + d];
    if (j >= 0 && w.m.land[j] && w.cul[j] === v.cul && canLearn(w.k0[j], w.k1[j], t)) learn(w, j, t);
  }
  const first = !w.firsts[q.key];
  w.firsts[q.key] ||= w.year;
  const town = w.city[v.c] ? V(w.cities[w.city[v.c]]) : nearCity(w, v.c);
  const now = person(w, v.cul, 30).name;
  ev(
    w,
    'tech',
    first ? 3 : 2,
    late
      ? `In ${town} the ${C(w.cultures[v.cul])} still tell what ${v.who} saw ${w.year - v.y} years ago: ${h.sees}. ${now} hears it, ${h.does}, and has ${q.name.toLowerCase()}${first ? '. Nobody else in the world does' : ''}`
      : `${v.who} of ${town} has thought for ${Math.max(1, w.year - v.y)} years about ${h.sees}. Then ${v.who} ${h.does}. It is ${q.name.toLowerCase()}${first ? ', and nobody else in the world has it' : ''}`,
    v.c,
  );
}
export function visions(w: World) {
  if (!w.visions?.length) return;
  for (const v of w.visions) {
    if (v.done || !w.m.land[v.c]) continue;
    const h = HINTS[v.h];
    const t = ready(w, v.c, h);
    if (t === -2 || w.pop[v.c] < 0.3 || w.cul[v.c] !== v.cul) {
      // They found out without it, or there is nobody left who remembers.
      if (t === -2 || w.year - v.y > VISION.tries) v.done = w.year;
      continue;
    }
    const wits = 0.4 + w.cultures[v.cul].tr[4];
    if (t >= 0 && chance(w, (v.odd ? VISION.later : VISION.makes) * wits)) make(w, v, h, t);
    else if (!v.odd && (t < 0 ? w.year - v.y > 4 && chance(w, 0.15) : w.year - v.y > VISION.tries)) {
      makeOdd(w, v, h);
    }
  }
  w.visions = w.visions.filter(v => !v.done && w.year - v.y < VISION.keeps);
}
