// Puts the causes that the simulation kept with an event into words, and finds in the chronicle what stands behind them.
import type { CauseKey, Why } from '../sim/reasons';
import { the, upper } from '../sim/core';
import type { Ev, EvKind } from '../sim/types';

interface Told {
  /** The cause as a sentence. `a` is the realm it is about, `b` the one against it, `x` whatever name came with it. */
  says: (a: string, b: string, x: string) => string;
  /** Where earlier events that led to it are looked for: their kinds, whose they must be, and how far back. */
  behind?: { kinds: EvKind[]; whose: 'a' | 'b' | 'both' | 'x' | 'place'; years: number };
}
/** One line for each cause. A new cause in sim/reasons needs a line here, and the type check says so. */
export const TOLD: Record<CauseKey, Told> = {
  distance: {
    says: a => `They lived too far from the court of ${a} to feel its hand`,
    behind: { kinds: ['war'], whose: 'a', years: 60 },
  },
  doubt: {
    says: a => `Few still believed that ${a} had the right to rule`,
    behind: { kinds: ['ruler', 'war', 'state'], whose: 'a', years: 40 },
  },
  war: {
    says: a => `${a} had bled itself in war`,
    behind: { kinds: ['war'], whose: 'a', years: 30 },
  },
  debt: {
    says: a => `The treasury of ${a} was empty`,
    behind: { kinds: ['war', 'trade', 'state'], whose: 'a', years: 30 },
  },
  rot: {
    says: a => `Offices in ${a} were for sale, and the courts were slow`,
    behind: { kinds: ['ruler', 'state'], whose: 'a', years: 60 },
  },
  size: {
    says: a => `${a} had grown wider than one court can mind`,
    behind: { kinds: ['war', 'state'], whose: 'a', years: 90 },
  },
  dues: {
    says: a => `${a} took more in dues than people would bear`,
    behind: { kinds: ['trade', 'state'], whose: 'a', years: 60 },
  },
  foreign: {
    says: (a, _, x) =>
      x ? `They were ${x}, and ${a} was not` : `They were another people than the one that ruled ${a}`,
    behind: { kinds: ['culture', 'war'], whose: 'x', years: 150 },
  },
  faith: {
    says: (a, b, x) =>
      !x
        ? 'They prayed differently'
        : b
          ? `${b} follows ${x}, and ${a} does not`
          : `They followed ${x}, and the court of ${a} did not`,
    behind: { kinds: ['faith'], whose: 'x', years: 200 },
  },
  madness: {
    says: a => `The ruler of ${a} was out of their mind`,
    behind: { kinds: ['ruler'], whose: 'a', years: 30 },
  },
  plague: {
    says: () => 'There was sickness in the streets',
    behind: { kinds: ['nature'], whose: 'place', years: 8 },
  },
  unrest: {
    says: a => `There was anger in most provinces of ${a}`,
    behind: { kinds: ['city', 'war', 'state'], whose: 'a', years: 25 },
  },
  numbers: {
    says: (a, b) => `${a} could call up more people than ${b}`,
    behind: { kinds: ['war', 'state'], whose: 'a', years: 60 },
  },
  allies: {
    says: (a, b) => `More friends came to the side of ${a} than to that of ${b}`,
    behind: { kinds: ['state'], whose: 'a', years: 60 },
  },
  spirit: {
    says: (a, b) => `The people of ${a} held together better than those of ${b}`,
  },
  general: {
    says: (a, b, x) => (x ? `${x} of ${a} was the better general` : `${a} was better led than ${b}`),
    behind: { kinds: ['ruler'], whose: 'a', years: 40 },
  },
  purse: {
    says: (_, b) => `${b} could no longer pay its soldiers`,
    behind: { kinds: ['war', 'trade', 'state'], whose: 'b', years: 30 },
  },
  weary: {
    says: (_, b) => `${b} was the more worn out by fighting`,
    behind: { kinds: ['war'], whose: 'b', years: 30 },
  },
  arms: {
    says: (a, b) => `The smiths of ${a} knew better metal than those of ${b}`,
    behind: { kinds: ['tech'], whose: 'a', years: 250 },
  },
  learning: {
    says: (a, b) => `The soldiers of ${a} knew ways to fight that ${b} did not`,
    behind: { kinds: ['tech', 'war'], whose: 'a', years: 200 },
  },
  champion: {
    says: a => `Something more than human fought for ${a}`,
    behind: { kinds: ['war', 'faith', 'god'], whose: 'a', years: 60 },
  },
  helpers: {
    says: a => `${a} had help that others did not`,
    behind: { kinds: ['war', 'faith', 'god'], whose: 'a', years: 60 },
  },
  stronger: {
    says: (a, b) => `${a} was the stronger, and knew it. ${b} was the weaker, and knew it too`,
    behind: { kinds: ['war', 'state'], whose: 'a', years: 60 },
  },
  ambition: {
    says: (a, _, x) =>
      x ? `${x} of ${a} wanted more than there was at home` : `${a} had an ambitious ruler`,
    behind: { kinds: ['ruler'], whose: 'a', years: 40 },
  },
  warlike: {
    says: a => `In ${a} a war is a thing to be proud of`,
  },
  great: {
    says: (a, _, x) => `${x || `The ruler of ${a}`} was one of the few who can move a whole people`,
    behind: { kinds: ['ruler'], whose: 'a', years: 40 },
  },
  lost: {
    says: (a, b) => `${b} held land that ${a} still called its own`,
    behind: { kinds: ['war'], whose: 'both', years: 300 },
  },
  goods: {
    says: (a, b) => `${b} had goods that ${a} had to do without`,
  },
  grudge: {
    says: (a, b) => `${a} had not forgiven ${b}`,
    behind: { kinds: ['war', 'state', 'ruler'], whose: 'both', years: 150 },
  },
  border: {
    says: (a, b) => `${a} and ${b} shared a long border, and every stone of it is an argument`,
  },
  tongue: {
    says: (a, b) => `${a} and ${b} could not understand a word the other said`,
  },
  crowd: {
    says: () => 'More people lived close together here than in most towns',
  },
  trade: {
    says: () => 'Half the world came through its gates, and brought what it had',
    behind: { kinds: ['trade'], whose: 'place', years: 80 },
  },
  filth: {
    says: () => 'The streets were dirtier than elsewhere',
    behind: { kinds: ['city'], whose: 'place', years: 80 },
  },
  nodoctor: {
    says: () => 'Nobody here knew what to do against it',
  },
  curious: {
    says: () => 'This people cannot leave a thing alone until it knows how it works',
  },
  letters: {
    says: () => 'They could write down what they tried, and read what others had',
    behind: { kinds: ['tech', 'culture'], whose: 'place', years: 400 },
  },
  schools: {
    says: () => 'There were schools where people were paid to argue',
    behind: { kinds: ['tech', 'city'], whose: 'place', years: 200 },
  },
  scholars: {
    says: () => 'Masters had passed their craft on for generations',
  },
  need: {
    says: () => 'They fought often, and looked for better ways to do it',
    behind: { kinds: ['war'], whose: 'a', years: 60 },
  },
  place: {
    says: () => 'The land here asked for it, and had what it took',
  },
  peace: {
    says: () => 'It was quiet enough to think',
  },
  minds: {
    says: () => 'They no longer had to do the thinking alone',
    behind: { kinds: ['tech'], whose: 'place', years: 150 },
  },
};
export interface Reason {
  key: CauseKey;
  share: number;
  s: string;
  /** Earlier events that stand behind it, oldest first. */
  behind: Ev[];
}
/** The causes of an event in words, with what the chronicle says came before each. `near` tells whether two places are close. */
export function reasons(
  e: Ev,
  evs: Ev[],
  nameOf: (pol: number) => string,
  near: (a: number, b: number) => boolean,
): Reason[] {
  const why = e.why as Why;
  const tag = (id?: number) => (id ? `[[p${id}|` : '\n');
  /** The name it had then, if the event says it, with an article where one belongs. */
  const realm = (id?: number) => {
    if (!id) return '';
    const name = new RegExp(`\\[\\[p${id}\\|([^\\]]+)`).exec(e.s)?.[1] ?? nameOf(id);
    return `${the(name) === name ? '' : 'the '}[[p${id}|${name}]]`;
  };
  const [a, b] = [realm(why.of), realm(why.by)];
  const used = new Set<Ev>();
  return why.list.map(([key, share, x = '']): Reason => {
    const t = TOLD[key];
    const q = t.behind;
    const found = !q
      ? []
      : evs
          .filter(o => {
            if (
              o === e ||
              o.y > e.y ||
              o.y < e.y - q.years ||
              !q.kinds.includes(o.k) ||
              used.has(o) ||
              o.s === e.s
            )
              {return false;}
            if (q.whose === 'a') return o.s.includes(tag(why.of));
            if (q.whose === 'b') return o.s.includes(tag(why.by));
            if (q.whose === 'both') return o.s.includes(tag(why.of)) && o.s.includes(tag(why.by));
            if (q.whose === 'x')
              {return !!x && o.s.includes(x.slice(0, x.indexOf('|') + 1)) && x.includes('|');}
            return o.c >= 0 && e.c >= 0 && near(o.c, e.c);
          })
          // Large events first, and among equals those that keep causes of their own, so that the trail goes on.
          .sort(
            (m, n) =>
              n.i * 2 + (n.why ? 1.5 : 0) + n.y / q.years - (m.i * 2 + (m.why ? 1.5 : 0) + m.y / q.years),
          )
          .slice(0, 2)
          .sort((m, n) => m.y - n.y);
    for (const o of found) used.add(o);
    return { key, share, s: upper(t.says(a, b, x)), behind: found };
  });
}
