// What a faith believes about the beginning, which days it keeps, and what it thinks of its relatives. The story is
// grown from the land its founders looked at every morning. The holy days are things that happened.
import { hash } from '../sim/rng';
import { F, P, V } from '../sim/core';
import type { Religion, World } from '../sim/types';

export interface Creed {
  story: string;
  days: { n: string; s: string }[];
  split: string;
  kin: string[];
}
interface Land {
  before: string;
  land: string;
  from: string;
  why: string;
  end: string;
}
const LANDS: Record<string, Land[]> = {
  sea: [
    {
      before: 'salt water with nobody to complain about it',
      land: 'the shore',
      from: 'wet sand',
      why: 'they fall apart when they dry out',
      end: 'the tide will come in and not go back',
    },
    {
      before: 'one long wave',
      land: 'the first island',
      from: 'driftwood',
      why: 'no one is ever quite where they meant to be',
      end: 'every ship will come home at once',
    },
    {
      before: 'fog, and something breathing in it',
      land: 'the harbour',
      from: 'fish that got ideas',
      why: 'they still gape when surprised',
      end: 'the sea will ask for its salt back',
    },
    {
      before: 'a flood that had not been told to stop',
      land: 'the cliffs',
      from: 'shells',
      why: 'you can hear the sea in the quiet ones',
      end: 'the gulls will be right about something',
    },
  ],
  cold: [
    {
      before: 'ice, and under it more ice',
      land: 'the first fire',
      from: 'breath and snow',
      why: 'they can be seen best in winter',
      end: 'the last ember will be passed to someone who drops it',
    },
    {
      before: 'a night with no edges',
      land: 'the frozen north',
      from: 'bone and fat',
      why: 'they are always hungry',
      end: 'the sun will go down and find it prefers it there',
    },
  ],
  forest: [
    {
      before: 'a single seed',
      land: 'the great wood',
      from: 'bark',
      why: 'the old ones are rough and the young ones bend',
      end: 'the forest will take its paths back',
    },
    {
      before: 'green silence',
      land: 'the oldest tree',
      from: 'acorns no pig would eat',
      why: 'so few of them amount to anything',
      end: 'an axe will be made that cannot be put down',
    },
  ],
  grass: [
    {
      before: 'wind with nothing to push',
      land: 'the open plain',
      from: 'river mud and straw',
      why: 'they crack in dry years',
      end: 'the wind will stop, and everyone will hear what was under it',
    },
    {
      before: 'a sky lying flat on the ground',
      land: 'the grass',
      from: "dust from a horse's back",
      why: 'they cannot sit still',
      end: 'the horizon will arrive',
    },
  ],
  desert: [
    {
      before: 'fire, which burned out for lack of company',
      land: 'the desert',
      from: 'ash and a little spit',
      why: 'water is the only thing they will not joke about',
      end: 'the last well will ask who has been drinking',
    },
    {
      before: 'light, far too much of it',
      land: 'the first shadow',
      from: 'the shadow of a stone',
      why: 'they are at their best in the evening',
      end: 'the sun will come down to see what the noise was',
    },
  ],
  jungle: [
    {
      before: 'rain that had not yet found a place to land',
      land: 'the wet forest',
      from: "red clay and a frog's voice",
      why: 'they are loudest before a storm',
      end: 'the rain will finish its sentence',
    },
    {
      before: 'a drum that no one was playing',
      land: 'the river and everything in it',
      from: 'roots that would not lie down',
      why: "they are always in each other's way",
      end: 'the vines will reach the moon',
    },
  ],
  mountain: [
    {
      before: 'stone, thinking',
      land: 'the mountains',
      from: 'gravel',
      why: 'they come in heaps and are hard to walk over',
      end: 'the mountains will lie down',
    },
    {
      before: 'a great fall, with no bottom to it',
      land: 'the first ledge',
      from: 'the chips left by the chisel',
      why: 'none of them is quite finished',
      end: 'the echo will answer before the shout',
    },
  ],
};
const near = (w: World, i: number): keyof typeof LANDS => {
  const m = w.m;
  const b = m.biome[i];
  for (let d = 0; d < 8; d++) {
    const q = m.nb[i * 8 + d];
    if (q >= 0 && !m.land[q]) return 'sea';
  }
  return b === 2 || b === 3 || b === 4
    ? 'cold'
    : b === 5
      ? 'forest'
      : b === 8 || b === 13
        ? 'desert'
        : b === 10 || b === 12
          ? 'jungle'
          : b === 11
            ? 'mountain'
            : 'grass';
};
const of = <T>(a: readonly T[], r: Religion, k: number, add = 0): T =>
  a[(hash(r.id * 13 + 5, k, 21) + add) % a.length];
const up = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Schisms keep their parent's story, so follow them back to whoever told it first. */
function root(w: World, r: Religion): Religion {
  let q = r;
  for (let k = 0; k < 40; k++) {
    const p = w.religions[q.parents[0]];
    if (!p || p.folk || p.god !== q.god || p.kind !== q.kind) break;
    q = p;
  }
  return q;
}
function story(w: World, r0: Religion): string {
  const r = root(w, r0);
  const g = r.god;
  const A = LANDS[near(w, r.holy)];
  const M = of(A, r, 11);
  const L = {
    before: of(A, r, 12).before,
    land: of(A, r, 13).land,
    from: M.from,
    why: M.why,
    end: of(A, r, 14).end,
  };
  const made = `People were made from ${L.from}, which is why ${L.why}.`;
  const end = `One day ${L.end}.`;
  let a: string;
  switch (r.kind) {
    case 'two powers':
      a = of(
        [
          `There were two in the beginning: ${g}, and one whose name is not written down. They fought over ${L.before}, and ${L.land} is where the first blow landed.`,
          `${g} made the days, and the Other made the nights to see if anyone would notice. ${up(L.land)} is the line between them.`,
        ],
        r,
        2,
      );
      break;
    case 'many gods':
      a = of(
        [
          `The gods drew lots for the world. ${g} drew last, got ${L.land}, and has been making the best of it ever since.`,
          `Before the gods there was ${L.before}. They came to a feast there, and ${g} was the only one who stayed to clean up. That was how ${L.land} was made.`,
        ],
        r,
        2,
      );
      break;
    case 'philosophy':
      a = of(
        [
          `${g} was never a god, as the faithful will explain at length. ${g} was the first to look at ${L.land} and ask what it was for.`,
          `At first there was ${L.before}, and there still is. ${g} only taught people to notice.`,
        ],
        r,
        2,
      );
      break;
    case 'mother goddess':
      a = of(
        [
          `${g} gave birth to ${L.land} first, and to people last of all, when she was tired.`,
          `${g} was alone with ${L.before}. She wept, and laughed, and ${L.land} is what was left on the floor.`,
        ],
        r,
        2,
      );
      break;
    case 'world spirit':
      a = of(
        [
          `Nothing was ever made. ${g} is asleep, and ${L.land} is the part of the dream that comes back most often.`,
          `There was ${L.before}, and it was ${g}. Then there was ${L.land}, and that was ${g} too.`,
        ],
        r,
        2,
      );
      break;
    default:
      a = of(
        [
          `Before anything there was ${L.before}. ${g} was alone in it for longer than there are numbers, then said one word, and the word was ${L.land}.`,
          `${g} looked at ${L.before} and was not satisfied. ${up(L.land)} took six days. The seventh was spent hiding the mistakes.`,
        ],
        r,
        2,
      );
  }
  return `${a} ${made} ${end}`;
}
function days(w: World, r: Religion): Creed['days'] {
  const o: { n: string; s: string; v: number }[] = [];
  const t = w.city[r.holy] ? w.cities[w.city[r.holy]] : null;
  const hold = w.own[r.holy] ? w.pol[w.own[r.holy]] : null;
  if (r.founder) {
    o.push({
      n: `${r.founder}'s Morning`,
      s: `On this day in year ${r.born} ${r.founder} first spoke${t ? `, in ${V(t)}` : ''}. ${of(['Everyone is late to work', 'Doors are left open', 'Bread is given away until it runs out', 'No one may finish an argument'], r, 3)}`,
      v: 9,
    });
  }
  if (!r.died && hold && hold.rel !== r.id && !w.religions[hold.rel].folk) {
    o.push({
      n: 'The Empty Chair',
      s: `One place at every table stays empty while ${P(hold)}, which keeps ${F(w.religions[hold.rel])}, holds the holy ground`,
      v: 8,
    });
  }
  for (const p of w.pol) {
    if (p && p.rel === r.id) {
      for (const x of p.reigns) {
        if (/Great|Pious|Saint|Holy/.test(x.ep) && x.from >= r.born) {
          o.push({
            n: `The Feast of Saint ${x.name}`,
            s: `${x.name} ${x.ep} of ${P(p)}, ${/office|throne|overthrown/.test(x.how) ? `who ${x.how === 'overthrown' ? 'was overthrown' : x.how} in year ${x.to}` : `who died in year ${x.to} (${x.how})`}. ${of(['The hymns leave out the taxes', 'The bones are kept in three different cities', 'Children are given the day off and a small sword', 'Portraits have grown taller every century'], r, x.to)}`,
            v: 3 + Math.min(4, p.peak / 120),
          });
        }
      }
    }
  }
  for (const x of w.wars) {
    if (
      x?.holy &&
      x.to &&
      [...x.a, ...x.d].some(i => w.pol[i]?.rel === r.id) &&
      x.from > r.born &&
      x.dead > 0
    ) {
      o.push({
        n: `The ${of(['Red', 'Long', 'Bitter', 'Silent'], r, x.id)} Fast`,
        s: `Nothing is eaten until dark, for the dead of the ${x.name}, which ended in year ${x.to}`,
        v: 2 + Math.min(5, Math.sqrt(x.dead) / 12),
      });
    }
  }
  for (const c of w.cities) {
    if (c) {
      for (const q of c.wonders) {
        if (q.rel === r.id && q.kind === 'temple') {
          o.push(
            q.gone
              ? {
                  n: 'The Night of Ashes',
                  s: `Every lamp is put out, because the ${q.name} was ${q.fate} in year ${q.gone}`,
                  v: 7.5,
                }
              : {
                  n: 'The Night of Lamps',
                  s: `Crowds walk to the ${q.name}${c.dead ? '' : ` in ${V(c)}`}, raised in year ${q.y}`,
                  v: 5,
                },
          );
        }
      }
    }
  }
  const out: Creed['days'] = [];
  for (const x of o.sort((a, b) => b.v - a.v)) {
    const k = x.n.split(' ').slice(-1)[0];
    const key = /^The Feast/.test(x.n) ? 'Feast' : k;
    if (
      out.length < 4 &&
      !out.some(y => (/^The Feast/.test(y.n) ? 'Feast' : y.n.split(' ').slice(-1)[0]) === key)
    ) {
      out.push({ n: x.n, s: x.s });
    }
  }
  return out;
}
export function creed(w: World, r: Religion): Creed | null {
  if (r.folk) return null;
  const p = w.religions[r.parents[0]];
  const q2 = r.parents[1] ? w.religions[r.parents[1]] : null;
  const kids = w.religions
    .filter(k => k && !k.folk && k.parents.includes(r.id))
    .sort((a, b) => b.peak - a.peak);
  const kin: string[] = [];
  let split = '';
  if (p && !p.folk && !q2) {
    const k = r.tenets.findIndex((t, i) => t !== p.tenets[i]);
    split =
      k >= 0
        ? `They left ${F(p)} in year ${r.born}. The old faith taught: ${p.tenets[k].toLowerCase()}. They answered: ${r.tenets[k].toLowerCase()}`
        : `They left ${F(p)} in year ${r.born} and agree with every word of it, except about who should read it aloud`;
  }
  if (p && !p.folk) {
    kin.push(
      `Of ${F(p)} they say ${of(['that it stopped reading halfway', 'that it kept the building and lost the key', 'nothing, and leave the room', 'that a grandmother may be loved without being obeyed'], r, 6)}`,
    );
  }
  for (const [n, k] of kids.slice(0, 2).entries()) {
    kin.push(
      `Of ${F(k)} they say ${of(['that children will shout to be noticed', 'that it copied the prayers and misspelled them', 'that it will be back by winter, as they have said every winter', 'that anyone can start a faith and most should not'], r, 50, n)}${k.died ? `. It has been gone since year ${k.died}` : ''}`,
    );
  }
  return { story: story(w, r), days: days(w, r), split, kin };
}
